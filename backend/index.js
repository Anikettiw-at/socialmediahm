import "./config/env.js";
import { server } from "./app.js";
import { connectDb } from "./database/db.js";

const port = process.env.PORT || 7000;

server.listen(port, () => {
  console.log(`Server is running on port ${port}`);
  connectDb();
});
