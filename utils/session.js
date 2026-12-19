const jwt = require("jsonwebtoken");
const name = () => process.env.COOKIE_NAME || "supportdesk_token";
exports.set = (res, user) =>
  res.cookie(
    name(),
    jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "8h" }),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 8 * 60 * 60 * 1000,
      path: "/",
    },
  );
exports.clear = (res) =>
  res.clearCookie(name(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  });
exports.safe = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
});
