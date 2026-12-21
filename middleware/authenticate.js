const jwt = require("jsonwebtoken");
const cookie = require("cookie");
const User = require("../models/User");

module.exports = async (req, res, next) => {
  try {
    const cookieName =
      process.env.COOKIE_NAME || "supportdesk_token";

    // 1. Try cookie-parser first
    let token = req.cookies?.[cookieName];

    // 2. Fallback: manually parse Cookie header
    if (!token && req.headers.cookie) {
      const parsedCookies = cookie.parse(req.headers.cookie);
      token = parsedCookies[cookieName];
    }

    // 3. Check whether token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        code: "COOKIE_MISSING",
        message: "Authentication required",
      });
    }

    // 4. Verify JWT
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // 5. Fetch authenticated user
    const user = await User.findById(payload.sub)
      .select("name email role isActive");

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        code: "ACCOUNT_UNAVAILABLE",
        message: "Account unavailable",
      });
    }

    req.user = user;
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      code: "SESSION_INVALID",
      message: "Invalid or expired session",
    });
  }
};
