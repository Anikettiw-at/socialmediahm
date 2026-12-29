import { after, before, mock, test } from "node:test";
import assert from "node:assert/strict";
import cloudinary from "cloudinary";
import { makePost, makeUser, startApp, stopApp } from "./helpers.js";
import { Post } from "../models/postModel.js";

// Tests asli Cloudinary account ko kabhi touch nahi karte
mock.method(cloudinary.v2.uploader, "upload", async () => ({
  public_id: "test-id",
  secure_url: "https://example.com/test.png",
}));
const destroy = mock.method(cloudinary.v2.uploader, "destroy", async () => ({}));

before(startApp);
after(stopApp);

test("feed pages contain every post once, newest first", async () => {
  const user = await makeUser();
  for (let i = 0; i < 5; i++) await makePost(user);

  const ids = [];
  let cursor = null;
  do {
    const url = `/api/post/feed?limit=2${cursor ? `&cursor=${cursor}` : ""}`;
    const { body } = await user.get(url).expect(200);
    ids.push(...body.posts.map((p) => p._id));
    cursor = body.nextCursor;
  } while (cursor);

  assert.equal(ids.length, 5);
  assert.deepEqual(ids, [...new Set(ids)].sort().reverse());
  await user.get("/api/post/feed?cursor=bad").expect(400);
});

test("feed and search do not expose emails", async () => {
  const user = await makeUser();
  await makePost(await makeUser());
  const feed = await user.get("/api/post/feed");
  const users = await user.get("/api/user/all");

  assert.ok(feed.body.posts.length && users.body.length);
  assert.doesNotMatch(feed.text + users.text, /user\d+@example\.com/);
});

test("uploads must match the post type", async () => {
  const user = await makeUser("Alice");
  const image = [Buffer.from("fake image"), { filename: "a.png", contentType: "image/png" }];

  const { body } = await user
    .post("/api/post/new?type=post")
    .field("caption", "hey")
    .attach("file", ...image)
    .expect(201);
  assert.equal(body.post.owner.name, "Alice");

  await user.post("/api/post/new?type=reel").attach("file", ...image).expect(400);
});

test("like reports its new state", async () => {
  const [owner, fan] = [await makeUser(), await makeUser()];
  const url = "/api/post/like/" + (await makePost(owner))._id;

  assert.equal((await fan.post(url).expect(200)).body.liked, true);
  assert.equal((await fan.post(url).expect(200)).body.liked, false);
});

test("simultaneous comments are all saved", async () => {
  const [owner, fan] = [await makeUser(), await makeUser()];
  const post = await makePost(owner);
  const url = "/api/post/comment/" + post._id;

  await Promise.all(Array.from({ length: 8 }, (_, i) => fan.post(url, { comment: `c${i}` }).expect(200)));
  assert.equal((await Post.findById(post._id)).comments.length, 8);
  await fan.post(url, { comment: "  " }).expect(400);
});

test("only the owner can edit or delete a post", async () => {
  const [owner, other] = [await makeUser(), await makeUser()];
  const post = await makePost(owner);
  await Post.updateOne({ _id: post._id }, { type: "reel" });
  const url = "/api/post/" + post._id;

  await other.put(url, { caption: "hacked" }).expect(403);
  await other.del(url).expect(403);
  await owner.put(url, { caption: "new" }).expect(200);
  await owner.del(url).expect(200);
  assert.equal(destroy.mock.calls.at(-1).arguments[1].resource_type, "video");
  assert.equal(await Post.findById(post._id), null);
});

test("only the commenter or post owner can delete a comment", async () => {
  const [owner, fan, stranger] = [await makeUser(), await makeUser(), await makeUser()];
  const post = await makePost(owner);
  const { body } = await fan.post("/api/post/comment/" + post._id, { comment: "nice" });
  const url = `/api/post/comment/${post._id}?commentId=${body.comments[0]._id}`;

  await stranger.del(url).expect(403);
  await fan.del(url).expect(200);
});

test("a profile lists only that user's posts and reels", async () => {
  const [a, b] = [await makeUser(), await makeUser()];
  const mine = await makePost(a);
  await makePost(b);

  const { body } = await b.get("/api/post/user/" + a.id).expect(200);
  assert.deepEqual(body.posts.map((p) => p._id), [mine.id]);
  assert.deepEqual(body.reels, []);
});

test("replies stay under one main comment and go away with it", async () => {
  const [owner, fan, other] = [await makeUser(), await makeUser(), await makeUser()];
  const post = await makePost(owner);
  const url = "/api/post/comment/" + post._id;

  const main = (await fan.post(url, { comment: "main" }).expect(200)).body.comments[0];
  const reply = (await other.post(url, { comment: "reply", replyTo: main._id }).expect(200)).body.comments.at(-1);
  assert.equal(reply.replyTo, main._id);
  const nested = (await fan.post(url, { comment: "reply to reply", replyTo: reply._id }).expect(200)).body.comments.at(-1);
  assert.equal(nested.replyTo, main._id);
  await fan.post(url, { comment: "separate" }).expect(200);

  await fan.post(url, { comment: "x", replyTo: "not-an-id" }).expect(400);
  await fan.post(url, { comment: "x", replyTo: post.id }).expect(404);

  await fan.del(`${url}?commentId=${main._id}`).expect(200);
  assert.deepEqual((await Post.findById(post._id)).comments.map((c) => c.comment), ["separate"]);
  await fan.post(url, { comment: "too late", replyTo: main._id }).expect(404);
});

test("a comment can be liked once per person and unliked", async () => {
  const [owner, fan] = [await makeUser(), await makeUser()];
  const post = await makePost(owner);
  const add = (comment) => owner.post("/api/post/comment/" + post._id, { comment }).expect(200);
  await add("first");
  const second = (await add("second")).body.comments[1];
  const like = (user) => user.post(`/api/post/comment/${post._id}/like/${second._id}`).expect(200);
  const likes = async () => (await Post.findById(post._id)).comments.map((c) => c.likes.length);

  assert.equal((await like(fan)).body.liked, true);
  assert.equal((await like(owner)).body.liked, true);
  assert.deepEqual(await likes(), [0, 2]);
  assert.equal((await like(fan)).body.liked, false);
  assert.deepEqual(await likes(), [0, 1]);

  await fan.post(`/api/post/comment/${post._id}/like/${post.id}`).expect(404);
  await fan.post(`/api/post/comment/${post._id}/like/bad`).expect(400);
});
