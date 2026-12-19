const mongoose = require("mongoose"),
  Ticket = require("../models/Ticket"),
  Comment = require("../models/Comment");
const valid = (id) => mongoose.Types.ObjectId.isValid(id);
exports.list = async (req, res, next) => {
  try {
    const {
        status,
        priority,
        category,
        search,
        page = 1,
        limit = 20,
      } = req.query,
      filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (search)
      filter.$or = [
        { title: { $regex: String(search).slice(0, 100), $options: "i" } },
        {
          description: { $regex: String(search).slice(0, 100), $options: "i" },
        },
      ];
    const p = Math.max(1, +page || 1),
      l = Math.min(100, Math.max(1, +limit || 20));
    const [data, total] = await Promise.all([
      Ticket.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((p - 1) * l)
        .limit(l),
      Ticket.countDocuments(filter),
    ]);
    res.json({
      success: true,
      data,
      pagination: { page: p, limit: l, total, pages: Math.ceil(total / l) },
    });
  } catch (e) {
    next(e);
  }
};
exports.get = async (req, res, next) => {
  try {
    if (!valid(req.params.id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid ticket ID" });
    const data = await Ticket.findById(req.params.id);
    if (!data)
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    res.json({ success: true, data });
  } catch (e) {
    next(e);
  }
};
exports.create = async (req, res, next) => {
  try {
    const { title, description, category, priority } = req.body;
    const data = await Ticket.create({
      title,
      description,
      category,
      priority,
      assignedTo:
        req.user.role === "Admin"
          ? req.body.assignedTo || "Unassigned"
          : "Unassigned",
      createdBy: req.user.name,
      createdById: req.user._id,
    });
    res.status(201).json({ success: true, data });
  } catch (e) {
    next(e);
  }
};
exports.update = async (req, res, next) => {
  try {
    if (!valid(req.params.id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid ticket ID" });
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket)
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    const admin = req.user.role === "Admin",
      assigned = [req.user.name, req.user.email].includes(ticket.assignedTo);
    if (!admin && !assigned)
      return res
        .status(403)
        .json({
          success: false,
          message: "Members may update only tickets assigned to them",
        });
    const fields = admin
      ? ["title", "description", "category", "priority", "status", "assignedTo"]
      : ["status"];
    for (const key of fields)
      if (req.body[key] !== undefined) ticket[key] = req.body[key];
    await ticket.save();
    res.json({ success: true, data: ticket });
  } catch (e) {
    next(e);
  }
};
exports.remove = async (req, res, next) => {
  try {
    if (!valid(req.params.id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid ticket ID" });
    const ticket = await Ticket.findByIdAndDelete(req.params.id);
    if (!ticket)
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    await Comment.deleteMany({ ticketId: ticket._id });
    res.json({ success: true, message: "Ticket deleted" });
  } catch (e) {
    next(e);
  }
};
exports.stats = async (req, res, next) => {
  try {
    const [total, byStatus, byPriority] = await Promise.all([
      Ticket.countDocuments(),
      Ticket.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Ticket.aggregate([{ $group: { _id: "$priority", count: { $sum: 1 } } }]),
    ]);
    res.json({ success: true, data: { total, byStatus, byPriority } });
  } catch (e) {
    next(e);
  }
};
exports.comments = async (req, res, next) => {
  try {
    if (!valid(req.params.id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid ticket ID" });
    if (!(await Ticket.exists({ _id: req.params.id })))
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    const data = await Comment.find({ ticketId: req.params.id }).sort({
      createdAt: 1,
    });
    res.json({ success: true, data });
  } catch (e) {
    next(e);
  }
};
exports.addComment = async (req, res, next) => {
  try {
    if (!valid(req.params.id))
      return res
        .status(400)
        .json({ success: false, message: "Invalid ticket ID" });
    if (!(await Ticket.exists({ _id: req.params.id })))
      return res
        .status(404)
        .json({ success: false, message: "Ticket not found" });
    if (!req.body.message?.trim())
      return res
        .status(400)
        .json({ success: false, message: "Message required" });
    const data = await Comment.create({
      ticketId: req.params.id,
      author: req.user.name,
      authorId: req.user._id,
      message: req.body.message,
    });
    res.status(201).json({ success: true, data });
  } catch (e) {
    next(e);
  }
};
