import { mock } from "node:test";
import bcrypt from "bcrypt";
import cloudinary from "cloudinary";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";

process.env.JWT_SEC = "test-secret";

// Tests asli Cloudinary account ko kabhi touch nahi karte
export const upload = mock.method(cloudinary.v2.uploader, "upload", async () => ({
  public_id: "test-id",
  secure_url: "https://example.com/test.png",
}));
export const destroy = mock.method(cloudinary.v2.uploader, "destroy", async () => ({}));

export const { default: app } = await import("../app.js");
const { User } = await import("../models/userModel.js");
const { default: jwt } = await import("jsonwebtoken");

// Har test file ka apna in-memory MongoDB hota hai, asli database use nahi hota
let mongo;
export const startDb = async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
};
export const stopDb = async () => {
  await mongoose.disconnect();
  await mongo.stop();
};

export const PASSWORD = "secret123";
const passwordHash = await bcrypt.hash(PASSWORD, 4);

export const createUser = async (name) => {
  const user = await User.create({
    name,
    email: `${name.toLowerCase()}@test.com`,
    password: passwordHash,
    gender: "male",
    profilePic: { id: "x", url: "https://example.com/x.png" },
  });
  const id = user._id.toString();
  const cookie = `token=${jwt.sign({ id }, process.env.JWT_SEC)}`;
  const call = (method) => (url) => request(app)[method](url).set("Cookie", cookie);

  return { id, cookie, get: call("get"), post: call("post"), put: call("put"), del: call("delete") };
};

export const image = [Buffer.from("fake image"), { filename: "a.png", contentType: "image/png" }];
