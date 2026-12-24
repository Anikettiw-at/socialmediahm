import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import { app, makeUser, request, startApp, stopApp } from "./helpers.js";
import { User } from "../models/userModel.js";

before(startApp);
after(stopApp);

test("login sets an HTTP-only cookie and never returns the password", async () => {
  await User.create({
    name: "Asha",
    email: "asha@example.com",
    password: await bcrypt.hash("secret123", 4),
    gender: "female",
  });
  const login = (password) =>
    request(app).post("/api/auth/login").send({ email: "asha@example.com", password });

  const res = await login("secret123").expect(200);
  assert.equal(res.body.user.name, "Asha");
  assert.equal(res.body.user.password, undefined);
  assert.match(res.headers["set-cookie"][0], /^token=.+HttpOnly/);

  await login("wrong").expect(400);
});

test("protected routes reject a missing or fake token", async () => {
  await request(app).get("/api/user/me").expect(401);
  await request(app).get("/api/user/me").set("Cookie", "token=fake").expect(401);
});

test("user search treats special characters as plain text and hides you", async () => {
  const me = await makeUser("Zed (one)");
  await makeUser("Zed (two)");

  const { body } = await me.get("/api/user/all?search=" + encodeURIComponent("zed (")).expect(200);
  assert.deepEqual(body.map((u) => u.name), ["Zed (two)"]);
  assert.equal((await me.get("/api/user/all?search=.*")).body.length, 0);
});

test("following is one-way and you can't follow yourself", async () => {
  const [a, b] = [await makeUser(), await makeUser()];
  await a.post(`/api/user/follow/${b.id}`).expect(200);
  assert.deepEqual((await b.get("/api/user/me")).body.followers, [a.id]);
  assert.deepEqual((await b.get("/api/user/me")).body.followings, []);
  await a.post(`/api/user/follow/${a.id}`).expect(400);
});
