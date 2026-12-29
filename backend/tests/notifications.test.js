import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import {
  app,
  makePost,
  makeUser,
  nextEvent,
  request,
  startApp,
  staysSilent,
  stopApp,
} from "./helpers.js";

before(startApp);
after(stopApp);

const list = async (user) => (await user.get("/api/notifications").expect(200)).body;

test("notifications need a login", async () => {
  await request(app).get("/api/notifications").expect(401);
  await request(app).put("/api/notifications/read").expect(401);
});

test("a follow notifies the user in real time, and unfollow removes it", async () => {
  const [asha, ben] = [await makeUser("Asha"), await makeUser("Ben")];
  const socket = await asha.socket();

  const event = nextEvent(socket, "notification");
  await ben.post(`/api/user/follow/${asha.id}`).expect(200);
  const live = await event;
  assert.equal(live.type, "follow");
  assert.equal(live.sender.name, "Ben");
  assert.equal(live.sender.password, undefined);

  let data = await list(asha);
  assert.equal(data.unreadCount, 1);
  assert.equal(data.notifications[0]._id, live._id);

  const removed = nextEvent(socket, "notificationRemoved");
  await ben.post(`/api/user/follow/${asha.id}`).expect(200);
  assert.equal(await removed, live._id);
  data = await list(asha);
  assert.deepEqual([data.unreadCount, data.notifications.length], [0, 0]);
});

test("liking, unliking and liking again leaves one notification", async () => {
  const [owner, fan] = [await makeUser(), await makeUser()];
  const post = await makePost(owner);

  for (let i = 0; i < 3; i++) await fan.post(`/api/post/like/${post._id}`).expect(200);

  const { notifications } = await list(owner);
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].type, "like");
  assert.equal(notifications[0].post.post.url, "https://example.com/p.png");
});

test("a comment notifies the owner, and deleting the comment removes it", async () => {
  const [owner, fan] = [await makeUser(), await makeUser()];
  const post = await makePost(owner);

  await fan.post(`/api/post/comment/${post._id}`, { comment: "Great photo" }).expect(200);
  const [item] = (await list(owner)).notifications;
  assert.equal(item.type, "comment");
  assert.equal(item.text, "Great photo");

  await fan.del(`/api/post/comment/${post._id}?commentId=${item.commentId}`).expect(200);
  assert.equal((await list(owner)).notifications.length, 0);
});

test("a reply notifies the commenter, and the owner only once", async () => {
  const [owner, fan] = [await makeUser(), await makeUser()];
  const post = await makePost(owner);
  const url = `/api/post/comment/${post._id}`;

  const ownComment = (await owner.post(url, { comment: "Ask me anything" }).expect(200)).body.comments[0];
  await fan.post(url, { comment: "Which camera?", replyTo: ownComment._id }).expect(200);
  assert.deepEqual((await list(owner)).notifications.map((n) => n.type), ["reply"]);

  const question = (await fan.post(url, { comment: "Nice light" }).expect(200)).body.comments.at(-1);
  await owner.post(url, { comment: "Thanks!", replyTo: question._id }).expect(200);
  const [item] = (await list(fan)).notifications;
  assert.deepEqual([item.type, item.text], ["reply", "Thanks!"]);
});

test("a liked comment notifies its author, and unliking removes it", async () => {
  const [owner, fan] = [await makeUser(), await makeUser()];
  const post = await makePost(owner);
  const { body } = await fan.post(`/api/post/comment/${post._id}`, { comment: "Great photo" }).expect(200);
  const like = () => owner.post(`/api/post/comment/${post._id}/like/${body.comments[0]._id}`).expect(200);

  await like();
  assert.deepEqual((await list(fan)).notifications.map((n) => n.type), ["commentLike"]);
  await like();
  assert.equal((await list(fan)).notifications.length, 0);
});

test("your own likes and comments do not notify you", async () => {
  const owner = await makeUser();
  const post = await makePost(owner);
  const socket = await owner.socket();

  const silent = staysSilent(socket, "notification");
  await owner.post(`/api/post/like/${post._id}`).expect(200);
  await owner.post(`/api/post/comment/${post._id}`, { comment: "Mine" }).expect(200);
  await silent;
  assert.equal((await list(owner)).notifications.length, 0);
});

test("mark all read only changes your own notifications", async () => {
  const [a, b, fan] = [await makeUser(), await makeUser(), await makeUser()];
  await fan.post(`/api/user/follow/${a.id}`).expect(200);
  await fan.post(`/api/user/follow/${b.id}`).expect(200);

  await a.put("/api/notifications/read").expect(200);
  assert.equal((await list(a)).unreadCount, 0);
  assert.equal((await list(b)).unreadCount, 1);
});

test("older notifications load page by page", async () => {
  const [owner, fan] = [await makeUser(), await makeUser()];
  const post = await makePost(owner);
  for (let i = 0; i < 25; i++)
    await fan.post(`/api/post/comment/${post._id}`, { comment: `c${i}` }).expect(200);

  const first = await list(owner);
  assert.equal(first.notifications.length, 20);
  assert.equal(first.hasMore, true);
  assert.equal(first.notifications[0].text, "c24");

  const cursor = first.notifications.at(-1)._id;
  const { body: second } = await owner.get(`/api/notifications?before=${cursor}`).expect(200);
  assert.deepEqual(
    second.notifications.map((n) => n.text),
    ["c4", "c3", "c2", "c1", "c0"]
  );
  assert.equal(second.hasMore, false);

  await owner.get("/api/notifications?before=abc").expect(400);
});
