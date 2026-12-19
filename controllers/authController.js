const User = require("../models/User");
const session = require("../utils/session");
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res
        .status(400)
        .json({ success: false, message: "Email and password required" });
    const user = await User.findOne({
      email: String(email).toLowerCase().trim(),
    }).select("+password");
    if (!user || !(await user.comparePassword(password)))
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    if (!user.isActive)
      return res
        .status(403)
        .json({ success: false, message: "Account deactivated" });
    session.set(res, user);
    res.json({ success: true, data: { user: session.safe(user) } });
  } catch (e) {
    next(e);
  }
};
exports.logout = (req, res) => {
  session.clear(res);
  res.json({ success: true, message: "Logged out" });
};
exports.me = (req, res) =>
  res.json({ success: true, data: { user: session.safe(req.user) } });
