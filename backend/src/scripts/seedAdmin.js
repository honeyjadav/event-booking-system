require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

(async () => {
  const email = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    console.error("Set ADMIN_PASSWORD in .env first");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  await User.findOneAndUpdate(
    { email },
    { name: "Admin", email, password: await bcrypt.hash(password, 10), role: "admin" },
    { upsert: true, runValidators: true }
  );
  console.log(`Admin ready: ${email}`);
  await mongoose.disconnect();
})();