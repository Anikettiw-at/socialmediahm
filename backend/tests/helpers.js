import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import request from "supertest";
import { io as connect } from "socket.io-client";

process.env.JWT_SEC = "test-secret";
process.env.LOG_LEVEL = "silent";

// JWT_SEC set hone ke baad hi app load karo
const { app, server, io } = await import("../app.js");
const { User } = await import("../models/userModel.js");
const { Post } = await import("../models/postModel.js");

let memoryServer;
const sockets = [];

// TEST_MONGO_URL diya ho toh wahi database, warna in-memory MongoDB
export const startApp = async () => {
  let url = process.env.TEST_MONGO_URL;
  if (!url) {
    const { MongoMemoryServer } = await import("mongodb-memory-server-core");
    memoryServer = await MongoMemoryServer.create();
    url = memoryServer.getUri();
  }
  await mongoose.connect(url, { dbName: "test_" + randomBytes(6).toString("hex") });
  await new Promise((resolve) => server.listen(0, resolve));
};

export const stopApp = async () => {
  sockets.forEach((socket) => socket.close());
  await new Promise((resolve) => io.close(resolve));
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await memoryServer?.stop();
};

const cookieFor = (user) =>
  "token=" + jwt.sign({ id: user._id }, process.env.JWT_SEC);

let count = 0;
export const makeUser = async (name = "User") => {
  count++;
  const user = await User.create({
    name,
    email: `user${count}@example.com`,
    password: "not-a-real-hash",
    gender: "female",
    profilePic: { id: "pic", url: "https://example.com/pic.png" },
  });
  const cookie = cookieFor(user);
  const call = (method) => (url, body) =>
    request(app)[method](url).set("Cookie", cookie).send(body);

  return {
    id: user._id.toString(),
    get: call("get"),
    post: call("post"),
    put: call("put"),
    del: call("delete"),
    // Logged-in socket; connect hone tak wait karta hai
    socket: async () => {
      const socket = connect(`http://localhost:${server.address().port}`, {
        extraHeaders: { Cookie: cookie },
        transports: ["websocket"],
      });
      sockets.push(socket);
      await new Promise((resolve, reject) => {
        socket.on("connect", resolve);
        socket.on("connect_error", reject);
      });
      return socket;
    },
  };
};

export const makePost = (owner) =>
  Post.create({
    caption: "Hello",
    type: "post",
    owner: owner.id,
    post: { id: "p", url: "https://example.com/p.png" },
  });

export const nextEvent = (socket, name) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`No "${name}" event`)), 3000);
    socket.once(name, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });

// Check karo ki event nahi aaya
export const staysSilent = (socket, name, ms = 300) =>
  new Promise((resolve, reject) => {
    const fail = () => reject(new Error(`Unexpected "${name}" event`));
    socket.once(name, fail);
    setTimeout(() => {
      socket.off(name, fail);
      resolve();
    }, ms);
  });

export { app, request };
