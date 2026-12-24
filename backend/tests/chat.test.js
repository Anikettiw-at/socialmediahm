import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { io as connect } from "socket.io-client";
import { createUser, startDb, stopDb } from "./helpers.js";
import { io, server } from "../socket/socket.js";

let alice, bob, url;
before(async () => {
  await startDb();
  alice = await createUser("Alice");
  bob = await createUser("Bob");
  server.listen(0);
  await once(server, "listening");
  url = `http://localhost:${server.address().port}`;
});
after(async () => {
  await io.close();
  await stopDb();
});

const open = (cookie) =>
  connect(url, { extraHeaders: cookie ? { Cookie: cookie } : {}, reconnection: false, forceNew: true });

// once() jaisa, par event na aaye toh test atakne ke bajay fail hota hai
const next = (socket, event) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`No "${event}" event`)), 5000);
    socket.once(event, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });

test("socket refuses connections without a valid token", async () => {
  const socket = open();
  assert.equal((await next(socket, "connect_error")).message, "Unauthorized");
  socket.close();
});

test("messages, typing and read receipts arrive in real time", async () => {
  const a = open(alice.cookie);
  const b = open(bob.cookie);
  await Promise.all([next(a, "connect"), next(b, "connect")]);

  try {
    const typing = next(b, "typing");
    a.emit("typing", { to: bob.id, isTyping: true, from: "fake" });
    assert.deepEqual(await typing, { from: alice.id, isTyping: true });

    const incoming = next(b, "newMessage");
    const sent = await alice.post("/api/messages").send({ recieverId: bob.id, message: "hello" });
    assert.equal(sent.status, 201);
    assert.equal((await incoming).text, "hello");

    let [chat] = (await bob.get("/api/messages/chats")).body;
    assert.equal(chat.unreadCount, 1);
    assert.equal(chat.users[0].name, "Alice");
    assert.equal((await alice.get("/api/messages/chats")).body[0].unreadCount, 0);

    const seen = next(a, "messagesSeen");
    await bob.put("/api/messages/seen/" + alice.id);
    assert.equal((await seen).chatId, chat._id);
    [chat] = (await bob.get("/api/messages/chats")).body;
    assert.equal(chat.unreadCount, 0);

    const notification = next(b, "newNotification");
    await alice.post("/api/user/follow/" + bob.id);
    assert.equal((await notification).type, "follow");
  } finally {
    a.close();
    b.close();
  }
});

test("bad messages are rejected", async () => {
  const send = (body) => alice.post("/api/messages").send(body);

  assert.equal((await send({ recieverId: bob.id, message: "   " })).status, 400);
  assert.equal((await send({ recieverId: alice.id, message: "me" })).status, 400);
  assert.equal((await send({ recieverId: "bad", message: "hi" })).status, 400);
  assert.equal((await send({ recieverId: "0".repeat(24), message: "hi" })).status, 404);
});

test("a third user cannot read the conversation", async () => {
  const carol = await createUser("Carol");
  assert.equal((await carol.get("/api/messages/" + alice.id)).status, 404);
});
