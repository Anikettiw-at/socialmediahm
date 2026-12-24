import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import {
  makeUser,
  nextEvent,
  startApp,
  staysSilent,
  stopApp,
} from "./helpers.js";

before(startApp);
after(stopApp);

const makeGroup = async (admin, members, name = "Weekend trip") =>
  (
    await admin
      .post("/api/messages/group", { name, users: members.map((m) => m.id) })
      .expect(201)
  ).body;

const chatsOf = async (user) => (await user.get("/api/messages/chats").expect(200)).body;

test("one-to-one messages arrive in real time", async () => {
  const [a, b] = [await makeUser("A"), await makeUser("B")];
  const socket = await b.socket();

  const event = nextEvent(socket, "newMessage");
  await a.post("/api/messages", { recieverId: b.id, message: "hey" }).expect(201);
  assert.equal((await event).text, "hey");

  const { body } = await b.get(`/api/messages/${a.id}`).expect(200);
  assert.deepEqual(body.map((m) => m.text), ["hey"]);
});

test("creating a group checks the name and members", async () => {
  const [a, b, c] = [await makeUser(), await makeUser(), await makeUser()];
  const create = (body) => a.post("/api/messages/group", body);

  await create({ name: "  ", users: [b.id, c.id] }).expect(400);
  await create({ name: "x".repeat(51), users: [b.id, c.id] }).expect(400);
  await create({ name: "Ok", users: [b.id] }).expect(400);
  await create({ name: "Ok", users: [b.id, b.id, a.id] }).expect(400);
  await create({ name: "Ok", users: "nope" }).expect(400);
  await create({ name: "Ok", users: [{ $ne: null }, c.id] }).expect(400);
  await create({ name: "Ok", users: [b.id, "f".repeat(24)] }).expect(400);
  assert.equal((await chatsOf(a)).length, 0);
});

test("a new group appears for every member and notifies them", async () => {
  const [a, b, c] = [await makeUser("A"), await makeUser("B"), await makeUser("C")];
  const socket = await b.socket();
  const updated = nextEvent(socket, "chatUpdated");
  const notified = nextEvent(socket, "notification");

  const group = await makeGroup(a, [b, c]);
  assert.equal(group.admin, a.id);
  assert.deepEqual(group.users.map((u) => u.name).sort(), ["B", "C"]);
  assert.equal(await updated, group._id);
  assert.equal((await notified).text, "Weekend trip");

  const [forC] = await chatsOf(c);
  assert.equal(forC._id, group._id);
  assert.deepEqual(forC.users.map((u) => u.name).sort(), ["A", "B"]);
});

test("group messages reach the other members with the sender's name", async () => {
  const [a, b, c] = [await makeUser("A"), await makeUser("B"), await makeUser("C")];
  const group = await makeGroup(a, [b, c]);
  const [sa, sb, sc] = [await a.socket(), await b.socket(), await c.socket()];

  const events = [nextEvent(sb, "newMessage"), nextEvent(sc, "newMessage")];
  const silent = staysSilent(sa, "newMessage");
  await a.post(`/api/messages/group/${group._id}`, { message: "Hi all" }).expect(201);

  for (const message of await Promise.all(events)) {
    assert.equal(message.text, "Hi all");
    assert.equal(message.chatId, group._id);
    assert.equal(message.sender.name, "A");
  }
  await silent;

  assert.equal((await chatsOf(b))[0].latestMessage.text, "Hi all");
  const { body } = await b.get(`/api/messages/group/${group._id}`).expect(200);
  assert.equal(body.length, 1);
});

test("a group never gets mixed up with a one-to-one chat", async () => {
  const [a, b, c] = [await makeUser(), await makeUser(), await makeUser()];
  const group = await makeGroup(a, [b, c]);

  await a.get(`/api/messages/${b.id}`).expect(404);
  const { body } = await a
    .post("/api/messages", { recieverId: b.id, message: "private" })
    .expect(201);
  assert.notEqual(body.chatId, group._id);

  const { body: groupMessages } = await c.get(`/api/messages/group/${group._id}`).expect(200);
  assert.equal(groupMessages.length, 0);
});

test("outsiders cannot read, write or change a group", async () => {
  const [a, b, c, outsider] = await Promise.all(["A", "B", "C", "X"].map(makeUser));
  const url = `/api/messages/group/${(await makeGroup(a, [b, c]))._id}`;

  await outsider.get(url).expect(404);
  await outsider.post(url, { message: "hi" }).expect(404);
  await outsider.put(url, { name: "Hacked" }).expect(404);
  await outsider.post(`${url}/members`, { userId: outsider.id }).expect(404);
  await outsider.del(`${url}/members/${b.id}`).expect(404);
  await a.get("/api/messages/group/not-an-id").expect(404);
});

test("only the admin can rename the group and manage members", async () => {
  const [a, b, c, d] = await Promise.all(["A", "B", "C", "D"].map(makeUser));
  const url = `/api/messages/group/${(await makeGroup(a, [b, c]))._id}`;

  await b.put(url, { name: "New" }).expect(403);
  await b.post(`${url}/members`, { userId: d.id }).expect(403);
  await b.del(`${url}/members/${c.id}`).expect(403);

  assert.equal((await a.put(url, { name: " New " }).expect(200)).body.name, "New");
  const { body: added } = await a.post(`${url}/members`, { userId: d.id }).expect(200);
  assert.equal(added.users.length, 3);
  await a.post(`${url}/members`, { userId: d.id }).expect(400);

  await a.del(`${url}/members/${d.id}`).expect(200);
  await d.get(url).expect(404);
  assert.equal((await d.get("/api/notifications")).body.notifications.length, 0);
});

test("a removed member stops getting messages", async () => {
  const [a, b, c] = [await makeUser(), await makeUser(), await makeUser()];
  const url = `/api/messages/group/${(await makeGroup(a, [b, c]))._id}`;
  const socket = await c.socket();

  const updated = nextEvent(socket, "chatUpdated");
  await a.del(`${url}/members/${c.id}`).expect(200);
  await updated;

  const silent = staysSilent(socket, "newMessage");
  await a.post(url, { message: "secret" }).expect(201);
  await silent;
});

test("when the admin leaves, the next member takes over; an empty group is deleted", async () => {
  const [a, b, c] = [await makeUser(), await makeUser(), await makeUser()];
  const url = `/api/messages/group/${(await makeGroup(a, [b, c]))._id}`;

  await a.del(`${url}/members/${a.id}`).expect(200);
  assert.equal((await chatsOf(a)).length, 0);
  assert.equal((await chatsOf(b))[0].admin, b.id);
  await b.put(url, { name: "Mine now" }).expect(200);

  await c.del(`${url}/members/${c.id}`).expect(200);
  await b.del(`${url}/members/${b.id}`).expect(200);
  assert.equal((await chatsOf(b)).length, 0);
});
