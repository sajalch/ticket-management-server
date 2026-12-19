const mongoose = require("mongoose"),
  Ticket = require("../models/Ticket"),
  Comment = require("../models/Comment"),
  User = require("../models/User");
const valid = (id) => mongoose.Types.ObjectId.isValid(id);

// Resolve an assignee against an active Member account. The API accepts an
// email (preferred) or exact name, but stores the canonical name/email plus ID.
async function resolveAssignee(value) {
  if (value === undefined || value === null || value === "" || value === "Unassigned") {
    return { assignedTo: "Unassigned", assignedToId: null };
  }

  const query = String(value).trim();
  const user = await User.findOne({
    role: "Member",
    isActive: true,
    $or: [{ email: query.toLowerCase() }, { name: query }],
  }).select("_id name email role isActive");

  if (!user) return null;
  return { assignedTo: user.email, assignedToId: user._id };
}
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

    // authenticate middleware loads the current user from the database.
    // Re-check it here so creator references cannot be forged by request data.
    const creator = await User.findById(req.user._id).select("_id name email role isActive");
    if (!creator || !creator.isActive) {
      return res.status(401).json({ success: false, message: "Valid active user required" });
    }

    let assignment = { assignedTo: "Unassigned", assignedToId: null };
    if (creator.role === "Admin" && req.body.assignedTo !== undefined) {
      assignment = await resolveAssignee(req.body.assignedTo);
      if (!assignment) {
        return res.status(400).json({
          success: false,
          message: "Assignee must be an existing active Member (provide their email or exact name)",
        });
      }
    }

    const data = await Ticket.create({
      title,
      description,
      category,
      priority,
      ...assignment,
      createdBy: creator.name,
      createdById: creator._id,
    });
    res.status(201).json({ success: true, data });
  } catch (e) {
    next(e);
  }
};
exports.update = async (req, res, next) => {
  try {
    if (!valid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid ticket ID" });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }

    const admin = req.user.role === "Admin";
    const assigned =
      (ticket.assignedToId && String(ticket.assignedToId) === String(req.user._id)) ||
      [req.user.name, req.user.email].includes(ticket.assignedTo);

    if (!admin && !assigned) {
      return res.status(403).json({
        success: false,
        message: "Members may update only tickets assigned to them",
      });
    }

    if (admin) {
      const allowedFields = ["title", "description", "category", "priority", "status"];
      for (const key of allowedFields) {
        if (req.body[key] !== undefined) ticket[key] = req.body[key];
      }

      if (req.body.assignedTo !== undefined) {
        const assignment = await resolveAssignee(req.body.assignedTo);
        if (!assignment) {
          return res.status(400).json({
            success: false,
            message: "Assignee must be an existing active Member (provide their email or exact name)",
          });
        }
        ticket.assignedTo = assignment.assignedTo;
        ticket.assignedToId = assignment.assignedToId;
      }
    } else {
      // Members may update status only; ignore/reject attempts to change other fields.
      const attemptedFields = Object.keys(req.body).filter((key) => key !== "status");
      if (attemptedFields.length) {
        return res.status(403).json({
          success: false,
          message: "Members may update only the ticket status",
        });
      }
      if (req.body.status !== undefined) ticket.status = req.body.status;
    }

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
