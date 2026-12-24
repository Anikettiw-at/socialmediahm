import { after, before, mock, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import cloudinary from "cloudinary";
import { app, makeUser, nextEvent, request, startApp, stopApp } from "./helpers.js";
import { User } from "../models/userModel.js";

mock.method(cloudinary.v2.uploader, "upload", async () => ({
  public_id: "test-id",
  secure_url: "https://example.com/test.png",
}));

before(startApp);
after(stopApp);

const image = [Buffer.from("fake image"), { filename: "a.png", contentType: "image/png" }];
const valid = { name: "Riya", email: "riya@example.com", password: "secret123", gender: "female" };
const register = (fields) => {
  const req = request(app).post("/api/auth/register");
  for (const [key, value] of Object.entries({ ...valid, ...fields })) req.field(key, value);
  return req;
};

test("register validates every field and the photo", async () => {
  const { body } = await register().attach("file", ...image).expect(201);
  assert.equal(body.user.password, undefined);

  await register().attach("file", ...image).expect(400); // duplicate email
  await register({ email: "nope" }).attach("file", ...image).expect(400);
  await register({ email: "b@example.com", password: "123" }).attach("file", ...image).expect(400);
  await register({ email: "c@example.com" }).expect(400);
  await register({ email: "d@example.com" })
    .attach("file", Buffer.from("x"), { filename: "x.js", contentType: "text/javascript" })
    .expect(400);
});

test("password change needs the old password", async () => {
  const user = await makeUser();
  await User.updateOne({ _id: user.id }, { password: await bcrypt.hash("secret123", 4) });
  const url = "/api/user/" + user.id;

  await user.post(url, { oldPassword: "wrong", newPassword: "newsecret" }).expect(400);
  await user.post(url, { oldPassword: "secret123", newPassword: "newsecret" }).expect(200);
});

test("invalid ids, unknown routes and unknown origins get clear errors, not 500", async () => {
  const user = await makeUser();
  await user.get("/api/user/not-an-id").expect(400);
  await user.post("/api/post/like/not-an-id").expect(400);
  await user.get("/api/post/user/not-an-id").expect(400);
  await user.get("/api/nope").expect(404);
  await request(app).get("/").set("Origin", "https://evil.example").expect(403);
  await request(app).get("/api/health").expect(200);
});

test("typing, unread counts and read receipts work", async () => {
  const [alice, bob] = [await makeUser("Alice"), await makeUser("Bob")];
  const [a, b] = [await alice.socket(), await bob.socket()];

  const typing = nextEvent(b, "typing");
  a.emit("typing", { to: bob.id, isTyping: true, from: "fake" });
  assert.deepEqual(await typing, { from: alice.id, isTyping: true });

  await alice.post("/api/messages", { recieverId: bob.id, message: "hello" }).expect(201);
  const [chat] = (await bob.get("/api/messages/chats")).body;
  assert.equal(chat.unreadCount, 1);
  assert.equal((await alice.get("/api/messages/chats")).body[0].unreadCount, 0);

  const seen = nextEvent(a, "messagesSeen");
  await bob.put("/api/messages/seen/" + alice.id).expect(200);
  assert.equal((await seen).chatId, chat._id);
  assert.equal((await bob.get("/api/messages/chats")).body[0].unreadCount, 0);
});

test("bad messages are rejected", async () => {
  const [alice, bob] = [await makeUser(), await makeUser()];
  const send = (recieverId, message) => alice.post("/api/messages", { recieverId, message });

  await send(bob.id, "   ").expect(400);
  await send(alice.id, "me").expect(400);
  await send("bad", "hi").expect(400);
  await send("0".repeat(24), "hi").expect(404);
});

// Aakhri test: ye is IP ki login limit khatam kar deta hai
test("login blocks operator injection and is rate limited", async () => {
  const login = (body) => request(app).post("/api/auth/login").send(body);

  await login({ email: { $ne: null }, password: "secret123" }).expect(400);
  let last;
  for (let i = 0; i < 20; i++) last = await login({ email: "x@example.com", password: "wrong" });
  assert.equal(last.status, 429);
  assert.ok(last.headers["retry-after"]);
});
