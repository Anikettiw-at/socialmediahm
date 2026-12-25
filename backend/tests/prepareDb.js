// npm test se pehle chalta hai. Test files parallel chalti hain; MongoDB pehle se download na ho
// toh sab ek saath usi file me download karne lagti hain aur tests kabhi kabhi fail hote hain
if (!process.env.TEST_MONGO_URL) {
  const { MongoBinary } = await import("mongodb-memory-server-core");
  await MongoBinary.getPath();
}
