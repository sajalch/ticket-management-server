const r = require("express").Router(),
  c = require("../controllers/authController"),
  auth = require("../middleware/authenticate"),
  limit = require("express-rate-limit");
r.post(
  "/login",
  limit({
    windowMs: 900000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
  }),
  c.login,
);
r.post("/logout", c.logout);
r.get("/me", auth, c.me);
module.exports = r;
