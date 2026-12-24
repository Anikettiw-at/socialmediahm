import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { Post } from "../models/postModel.js";
import { createUser, destroy, image, startDb, stopDb } from "./helpers.js";

let alice, bob;
before(async () => {
  await startDb();
  alice = await createUser("Alice");
  bob = await createUser("Bob");
});
after(stopDb);

const createPost = (owner, type = "post") =>
  Post.create({ caption: "hi", type, owner: owner.id, post: { id: "p", url: "u" } });

const notificationsOf = async (user) => (await user.get("/api/notifications")).body;

test("feed pages contain every post once, newest first", async () => {
  await Post.deleteMany();
  for (let i = 0; i < 5; i++) await createPost(alice);
  await createPost(alice, "reel");

  const ids = [];
  let cursor = null;
  do {
    const { body } = await bob.get("/api/post/feed").query({ limit: 2, ...(cursor && { cursor }) });
    ids.push(...body.posts.map((p) => p._id));
    cursor = body.nextCursor;
  } while (cursor);

  assert.equal(ids.length, 5);
  assert.deepEqual(ids, [...new Set(ids)].sort().reverse());
  assert.equal((await bob.get("/api/post/feed?cursor=bad")).status, 400);
});

test("feed and search do not expose emails", async () => {
  await createPost(alice);
  const feed = await bob.get("/api/post/feed");
  const users = await bob.get("/api/user/all");

  assert.ok(feed.body.posts.length && users.body.length);
  assert.doesNotMatch(feed.text + users.text, /@test\.com/);
});

test("uploads must match the post type", async () => {
  const ok = await alice.post("/api/post/new?type=post").field("caption", "hey").attach("file", ...image);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.post.owner.name, "Alice");

  const wrong = await alice.post("/api/post/new?type=reel").attach("file", ...image);
  assert.equal(wrong.status, 400);
});

test("like toggles and its notification follows", async () => {
  const post = await createPost(alice);
  const like = () => bob.post("/api/post/like/" + post._id);

  assert.equal((await like()).body.liked, true);
  let data = await notificationsOf(alice);
  assert.equal(data.unreadCount, 1);
  assert.equal(data.notifications[0].type, "like");
  assert.equal(data.notifications[0].sender.name, "Bob");

  assert.equal((await like()).body.liked, false);
  assert.equal((await notificationsOf(alice)).unreadCount, 0);

  await alice.post("/api/post/like/" + post._id); // khud ki post pe notification nahi
  assert.equal((await notificationsOf(alice)).unreadCount, 0);
});

test("simultaneous comments are all saved", async () => {
  const post = await createPost(alice);
  await Promise.all(
    Array.from({ length: 8 }, (_, i) => bob.post("/api/post/comment/" + post._id).send({ comment: `c${i}` }))
  );
  assert.equal((await Post.findById(post._id)).comments.length, 8);

  assert.equal((await bob.post("/api/post/comment/" + post._id).send({ comment: "  " })).status, 400);

  await alice.put("/api/notifications/read");
  assert.equal((await notificationsOf(alice)).unreadCount, 0);
});

test("only the owner can edit or delete a post", async () => {
  const post = await createPost(alice, "reel");
  const url = "/api/post/" + post._id;

  assert.equal((await bob.put(url).send({ caption: "hacked" })).status, 403);
  assert.equal((await bob.del(url)).status, 403);
  assert.equal((await alice.put(url).send({ caption: "new" })).status, 200);

  assert.equal((await alice.del(url)).status, 200);
  assert.equal(destroy.mock.calls.at(-1).arguments[1].resource_type, "video");
  assert.equal(await Post.findById(post._id), null);
});

test("only the commenter or post owner can delete a comment", async () => {
  const carol = await createUser("Carol");
  const post = await createPost(alice);
  const { body } = await bob.post("/api/post/comment/" + post._id).send({ comment: "nice" });
  const url = `/api/post/comment/${post._id}?commentId=${body.comments[0]._id}`;

  assert.equal((await carol.del(url)).status, 403);
  assert.equal((await bob.del(url)).status, 200);
});

test("follow and unfollow update both users", async () => {
  await bob.post("/api/user/follow/" + alice.id);
  assert.deepEqual((await alice.get("/api/user/me")).body.followers, [bob.id]);
  assert.deepEqual((await bob.get("/api/user/me")).body.followings, [alice.id]);

  await bob.post("/api/user/follow/" + alice.id);
  assert.deepEqual((await alice.get("/api/user/me")).body.followers, []);
  assert.equal((await bob.post("/api/user/follow/" + bob.id)).status, 400);
});

test("invalid ids give 400, not 500", async () => {
  assert.equal((await bob.get("/api/user/not-an-id")).status, 400);
  assert.equal((await bob.post("/api/post/like/not-an-id")).status, 400);
  assert.equal((await bob.get("/api/post/user/not-an-id")).status, 400);
});
