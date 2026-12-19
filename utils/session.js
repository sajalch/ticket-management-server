const jwt = require("jsonwebtoken");

const name = () => process.env.COOKIE_NAME || "supportdesk_token";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
  path: "/",
};

exports.set = (res, user) =>
  res.cookie(
    name(),
    jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "8h" }),
    {
      ...cookieOptions,
      maxAge: 8 * 60 * 60 * 1000,
    },
  );
exports.clear = (res) =>
  res.clearCookie(name(), {
    process.env.COOKIE_NAME || "token",
    ...cookieOptions
  });
exports.safe = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
});
