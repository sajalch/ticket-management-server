require("dotenv").config();
const mongoose = require("mongoose"),
  User = require("../models/User");
(async () => {
  try {
    if (
      !process.env.MONGODB_URI ||
      !process.env.ADMIN_EMAIL ||
      !process.env.ADMIN_PASSWORD
    )
      throw Error("Set MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD");
    if (process.env.ADMIN_PASSWORD.length < 10)
      throw Error("Admin password must be at least 10 characters");
    await mongoose.connect(process.env.MONGODB_URI);
    const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
    if (await User.exists({ email }))
      console.log("Admin already exists; no changes made");
    else {
      const u = await User.create({
        name: process.env.ADMIN_NAME || "System Admin",
        email,
        password: process.env.ADMIN_PASSWORD,
        role: "Admin",
      });
      console.log("Admin created:", u.email);
    }
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
