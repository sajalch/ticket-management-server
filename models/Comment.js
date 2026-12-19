const mongoose = require("mongoose");
const schema = new mongoose.Schema(
  {
    ticketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
      required: true,
      index: true,
    },
    author: { type: String, required: true, trim: true },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);
module.exports = mongoose.model("Comment", schema);
