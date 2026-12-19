const User = require("../models/User");
const safe = require("../utils/session").safe;
exports.list = async (req, res, next) => {
  try {
    const users = await User.find()
      .select("name email role isActive createdAt")
      .sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (e) {
    next(e);
  }
};
exports.create = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password)
      return res
        .status(400)
        .json({ success: false, message: "Name, email and password required" });
    if (password.length < 10)
      return res
        .status(400)
        .json({
          success: false,
          message: "Password must be at least 10 characters",
        });
    const user = await User.create({ name, email, password, role: "Member" });
    res.status(201).json({ success: true, data: { user: safe(user) } });
  } catch (e) {
    next(e);
  }
};
exports.update = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id && req.body.isActive === false)
      return res
        .status(400)
        .json({ success: false, message: "Cannot deactivate yourself" });
    const updates = {};
    if (typeof req.body.isActive === "boolean")
      updates.isActive = req.body.isActive;
    if (req.body.role !== undefined) {
      if (!["Admin", "Member"].includes(req.body.role))
        return res
          .status(400)
          .json({ success: false, message: "Invalid role" });
      updates.role = req.body.role;
    }
    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select("name email role isActive");
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    res.json({ success: true, data: user });
  } catch (e) {
    next(e);
  }
};
