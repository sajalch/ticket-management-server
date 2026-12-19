const jwt = require("jsonwebtoken");
const User = require("../models/User");
module.exports = async (req, res, next) => {
  try {
    const token = req.cookies?.[process.env.COOKIE_NAME || "supportdesk_token"];
    if (!token)
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select(
      "name email role isActive",
    );
    if (!user || !user.isActive)
      return res
        .status(401)
        .json({ success: false, message: "Account unavailable" });
    req.user = user;
    next();
  } catch (e) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired session" });
  }
};
