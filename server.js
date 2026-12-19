require("dotenv").config();

const express = require("express"),
  cors = require("cors"),
  cookieParser = require("cookie-parser"),
  helmet = require("helmet"),
  connectDB = require("./config/db"),
  errors = require("./middleware/errorMiddleware");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
  throw Error("JWT_SECRET must be at least 32 characters");

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use((req, res, next) => {
  if (["POST", "PATCH", "PUT", "DELETE"].includes(req.method)) {
    const origin = req.get("origin"),
      allowed = process.env.CLIENT_ORIGIN || "http://localhost:5173";
    if (origin && origin !== allowed)
      return res
        .status(403)
        .json({ success: false, message: "Untrusted origin" });
  }
  next();
});

app.get("/", (req, res) =>
  res.json({ success: true, message: "SupportDesk API running" }),
);
app.get("/api/health", (req, res) => res.json({ success: true, status: "ok" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/tickets", require("./routes/ticketRoutes"));
app.use((req, res) =>
  res.status(404).json({ success: false, message: "Route not found" }),
);

app.use(errors);

if (require.main === module)
  connectDB()
    .then(() =>
      app.listen(process.env.PORT || 5000, () => console.log("API listening")),
    )
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });

module.exports = app;
