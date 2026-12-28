import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import asyncHandler from "../utils/asyncHandler.js";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

// Notifications an admin sees: everything since their account was created (a new admin doesn't
// start with the whole history unread). The account's creation time comes from its ObjectId,
// as admin accounts have no createdAt. Operators are wrapped in trusted(): the app enables
// sanitizeFilter (config/db.js), which would otherwise strip them. Their values come from the
// signed-in user and a validated id, never from raw request input.
// Types no longer shown in the admin panel (Hire a Developer was removed); older ones stay stored
// but are left out of the list and the count.
const HIDDEN_TYPES = ["hire"];
const scopeFor = (user) => ({
  createdAt: mongoose.trusted({ $gte: user._id.getTimestamp() }),
  type: mongoose.trusted({ $nin: HIDDEN_TYPES }),
});
const unreadFor = (user) => ({ ...scopeFor(user), readBy: mongoose.trusted({ $ne: user._id }) });

const toItem = (doc, userId) => ({
  _id: doc._id,
  type: doc.type,
  title: doc.title,
  description: doc.description,
  link: doc.link,
  actor: doc.actor?.name || "",
  createdAt: doc.createdAt,
  read: (doc.readBy || []).some((id) => id.equals(userId)),
});

// GET /notifications?limit=20&before=<id>&unread=1
// The newest first, in pages: pass the last item's _id as `before` for the next page.
// Also returns the admin's total unread count, so one request serves the bell and the page.
export const list = asyncHandler(async (req, res) => {
  const user = req.user;
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  const filter = req.query.unread === "1" ? unreadFor(user) : scopeFor(user);
  if (req.query.before && mongoose.isValidObjectId(req.query.before)) {
    filter._id = mongoose.trusted({ $lt: new mongoose.Types.ObjectId(String(req.query.before)) });
  }

  const [docs, unread] = await Promise.all([
    Notification.find(filter).sort({ _id: -1 }).limit(limit + 1).lean(),
    Notification.countDocuments(unreadFor(user)),
  ]);

  return res.json({
    status: 1,
    data: {
      items: docs.slice(0, limit).map((doc) => toItem(doc, user._id)),
      hasMore: docs.length > limit,
      unread,
    },
  });
});

// POST /notifications/:id/read
export const markRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateOne({ _id: req.params.id }, { $addToSet: { readBy: req.user._id } });
  if (!result.matchedCount) return res.status(404).json({ status: 0, message: "Notification not found" });
  return res.json({ status: 1, message: "Marked as read" });
});

// POST /notifications/read-all
export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(unreadFor(req.user), { $addToSet: { readBy: req.user._id } });
  return res.json({ status: 1, message: "All notifications marked as read" });
});
