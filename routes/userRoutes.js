const r = require("express").Router(),
  c = require("../controllers/userController"),
  auth = require("../middleware/authenticate"),
  roles = require("../middleware/authorizeRoles");
r.use(auth, roles("Admin"));
r.get("/", c.list);
r.post("/", c.create);
r.patch("/:id", c.update);
module.exports = r;
