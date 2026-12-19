const r = require("express").Router(),
  c = require("../controllers/ticketController"),
  auth = require("../middleware/authenticate"),
  roles = require("../middleware/authorizeRoles");
r.use(auth);
r.get("/", c.list);
r.get("/stats", c.stats);
r.get("/:id/comments", c.comments);
r.post("/:id/comments", c.addComment);
r.get("/:id", c.get);
r.post("/", c.create);
r.patch("/:id", c.update);
r.delete("/:id", roles("Admin"), c.remove);
module.exports = r;
