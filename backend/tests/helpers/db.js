const mongoose = require("mongoose");

exports.connect = async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI);
};

exports.clear = async () => {
  // Safety: only ever delete data in a database with "test" in its name
  if (!mongoose.connection.name.includes("test")) {
    throw new Error("Refusing to clear a non-test database");
  }
  for (const c of Object.values(mongoose.connection.collections)) {
    await c.deleteMany({});
  }
};

exports.disconnect = async () => {
  await mongoose.disconnect();
};