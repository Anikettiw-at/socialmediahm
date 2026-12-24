import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { PASSWORD, app, createUser, image, startDb, stopDb } from "./helpers.js";

before(startDb);
after(stopDb);

const register = (fields) => {
  const req = request(app).post("/api/auth/register");
  for (const [key, value] of Object.entries(fields)) req.field(key, value);
  return req;
};
const valid = { name: "Riya", email: "riya@test.com", password: PASSWORD, gender: "female" };

test("register sets an HTTP-only cookie and never returns the password", async () => {
  const res = await register(valid).attach("file", ...image);

  assert.equal(res.status, 201);
  assert.match(res.headers["set-cookie"][0], /token=.+HttpOnly/);
  assert.equal(res.body.user.password, undefined);
});

test("register rejects duplicates, bad input and non-image files", async () => {
  const duplicate = await register(valid).attach("file", ...image);
  assert.equal(duplicate.status, 400);
  assert.equal(duplicate.body.message, "User Already Exist");

  const badEmail = await register({ ...valid, email: "nope" }).attach("file", ...image);
  assert.equal(badEmail.status, 400);

  const shortPassword = await register({ ...valid, email: "b@test.com", password: "123" }).attach("file", ...image);
  assert.equal(shortPassword.status, 400);

  const noPhoto = await register({ ...valid, email: "c@test.com" });
  assert.equal(noPhoto.status, 400);

  const script = await register({ ...valid, email: "d@test.com" }).attach("file", Buffer.from("x"), {
    filename: "x.js",
    contentType: "text/javascript",
  });
  assert.equal(script.status, 400);
});

test("protected routes reject missing and forged tokens", async () => {
  assert.equal((await request(app).get("/api/user/me")).status, 401);
  assert.equal((await request(app).get("/api/user/me").set("Cookie", "token=forged")).status, 401);
});

test("unknown routes and disallowed origins are refused", async () => {
  assert.equal((await request(app).get("/api/nope")).status, 404);
  assert.equal((await request(app).get("/").set("Origin", "https://evil.example")).status, 403);
});

test("password change needs the old password", async () => {
  const user = await createUser("Karan");
  const url = "/api/user/" + user.id;

  assert.equal((await user.post(url).send({ oldPassword: "wrong", newPassword: "newsecret" })).status, 400);
  assert.equal((await user.post(url).send({ oldPassword: PASSWORD, newPassword: "newsecret" })).status, 200);
});

// Aakhri test: ye is IP ki login limit khatam kar deta hai
test("login checks credentials, blocks operator injection and is rate limited", async () => {
  const login = (body) => request(app).post("/api/auth/login").send(body);

  assert.equal((await login({ email: valid.email, password: PASSWORD })).status, 200);
  assert.equal((await login({ email: valid.email, password: "wrong" })).status, 400);
  assert.equal((await login({ email: { $ne: null }, password: PASSWORD })).status, 400);

  let last;
  for (let i = 0; i < 18; i++) last = await login({ email: "x@test.com", password: "wrong" });
  assert.equal(last.status, 429);
  assert.ok(last.headers["retry-after"]);
});
