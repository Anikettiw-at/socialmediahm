import { after, before, mock, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import cloudinary from "cloudinary";
import { app, makePost, makeUser, request, startApp, stopApp } from "./helpers.js";
import { Post } from "../models/postModel.js";
import { User } from "../models/userModel.js";

mock.method(cloudinary.v2.uploader, "destroy", async () => ({}));

before(startApp);
after(stopApp);

const ids = (res) => res.body.posts.map((p) => p._id);

test("the following feed shows only people you follow and yourself", async () => {
  const [me, friend, stranger] = [await makeUser(), await makeUser(), await makeUser()];
  await me.post("/api/user/follow/" + friend.id).expect(200);
  const theirs = await makePost(friend);
  await makePost(stranger);
  const mine = await makePost(me);

  assert.deepEqual(ids(await me.get("/api/post/feed?scope=following")), [mine.id, theirs.id]);
});

test("hashtags are indexed, follow caption edits and trend", async () => {
  const user = await makeUser();
  const post = await makePost(user);
  await user.put("/api/post/" + post._id, { caption: "Hi #ReactJS #reactjs #नमस्ते" }).expect(200);

  assert.deepEqual([...(await Post.findById(post._id)).tags], ["reactjs", "नमस्ते"]);
  assert.deepEqual(ids(await user.get("/api/post/tag/ReactJS")), [post.id]);
  assert.deepEqual(ids(await user.get("/api/post/tag/" + encodeURIComponent("नमस्ते"))), [post.id]);
  const trending = (await user.get("/api/post/trending").expect(200)).body;
  assert.deepEqual(trending.find((t) => t.tag === "reactjs"), { tag: "reactjs", count: 1 });

  await user.put("/api/post/" + post._id, { caption: "plain" }).expect(200);
  assert.deepEqual(ids(await user.get("/api/post/tag/reactjs")), []);
});

test("saved posts are private, paginated and cleaned up on delete", async () => {
  const [me, owner] = [await makeUser(), await makeUser()];
  const posts = [await makePost(owner), await makePost(owner), await makePost(owner)];
  for (const p of posts)
    assert.equal((await me.post("/api/post/save/" + p._id).expect(200)).body.saved, true);

  const first = await me.get("/api/post/saved?limit=2");
  assert.deepEqual(ids(first), [posts[2].id, posts[1].id]);
  const second = await me.get("/api/post/saved?limit=2&cursor=" + first.body.nextCursor);
  assert.deepEqual(ids(second), [posts[0].id]);

  assert.equal((await me.post("/api/post/save/" + posts[0]._id)).body.saved, false);
  await owner.del("/api/post/" + posts[1]._id).expect(200);
  assert.deepEqual((await me.get("/api/user/me")).body.savedPosts, [posts[2].id]);
  assert.equal((await owner.get("/api/user/" + me.id)).body.savedPosts, undefined);
  await me.post("/api/post/save/" + "f".repeat(24)).expect(404);
  await me.post("/api/post/save/bad").expect(400);
});

test("a single post can be opened by link", async () => {
  const user = await makeUser("Asha");
  const post = await makePost(user);
  const { body } = await user.get("/api/post/single/" + post._id).expect(200);
  assert.equal(body.owner.name, "Asha");
  await user.get("/api/post/single/" + "f".repeat(24)).expect(404);
  await request(app).get("/api/post/single/" + post._id).expect(401);
});

test("profiles show the bio but never the email", async () => {
  const [me, other] = [await makeUser(), await makeUser()];
  await me.put("/api/user/" + me.id, { bio: "  Hello  " }).expect(200);
  await me.put("/api/user/" + me.id, { bio: "x".repeat(161) }).expect(400);

  const { body } = await other.get("/api/user/" + me.id).expect(200);
  assert.equal(body.bio, "Hello");
  assert.equal(body.email, undefined);
  assert.equal(body.tokenVersion, undefined);
  await me.put("/api/user/" + me.id, { bio: "" }).expect(200);
  assert.equal((await me.get("/api/user/me")).body.bio, "");
});

test("suggestions leave out you and people you already follow", async () => {
  const [me, friend, popular] = [await makeUser(), await makeUser(), await makeUser("Popular")];
  await me.post("/api/user/follow/" + friend.id);
  for (let i = 0; i < 3; i++) await (await makeUser()).post("/api/user/follow/" + popular.id);

  const { body } = await me.get("/api/user/suggestions").expect(200);
  assert.equal(body[0].name, "Popular");
  assert.equal(body[0].followersCount, 3);
  assert.ok(!body.some((u) => [me.id, friend.id].includes(u._id)));
});

test("changing the password logs out other devices but not this one", async () => {
  const user = await makeUser();
  await User.updateOne({ _id: user.id }, { password: await bcrypt.hash("secret123", 4) });
  const socket = await user.socket();
  const dropped = new Promise((resolve) => socket.once("disconnect", resolve));

  const res = await user
    .post("/api/user/" + user.id, { oldPassword: "secret123", newPassword: "newsecret" })
    .expect(200);
  await dropped;

  await user.get("/api/user/me").expect(401); // purana token
  await assert.rejects(user.socket());
  const cookie = res.headers["set-cookie"][0].split(";")[0];
  await request(app).get("/api/user/me").set("Cookie", cookie).expect(200);
});

test("email case does not matter when logging in", async () => {
  const password = await bcrypt.hash("secret123", 4);
  const base = { name: "C", gender: "male", password };
  await User.create([{ ...base, email: "new@example.com" }, { ...base, email: "Old@Example.com" }]);
  const login = (email) =>
    request(app).post("/api/auth/login").send({ email, password: "secret123" });

  await login("New@Example.com").expect(200);
  await login("Old@Example.com").expect(200); // purana account
});

test("long chats load the newest messages first, then older ones", async () => {
  const [a, b] = [await makeUser(), await makeUser()];
  for (let i = 0; i < 55; i++)
    await a.post("/api/messages", { recieverId: b.id, message: String(i) }).expect(201);

  const newest = (await b.get("/api/messages/" + a.id)).body;
  assert.equal(newest.length, 50);
  assert.equal(newest.at(-1).text, "54");
  const older = (await b.get(`/api/messages/${a.id}?before=${newest[0]._id}`)).body;
  assert.deepEqual(older.map((m) => m.text), ["0", "1", "2", "3", "4"]);
  await b.get(`/api/messages/${a.id}?before=bad`).expect(400);
});
