import Notification from "../models/Notification.js";

const clip = (text, max) => {
  const s = String(text ?? "").replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

// Records a notification for the admin panel. Best effort by design: it never throws and is not
// awaited by callers, so a failed write can't break the request that triggered it (a contact
// form still succeeds even if the notification can't be stored).
//
//   type         one of NOTIFICATION_TYPES (models/Notification.js)
//   title        short headline, e.g. "New contact enquiry"
//   description  one line of detail, e.g. "Priya Sharma · Mobile App Development"
//   link         admin panel path to open on click
//   actor        the signed-in admin (req.user) for admin-panel actions; it's created already
//                read by them, so only the other admins are notified
export function notify({ type, title, description = "", link = "", actor = null }) {
  const doc = {
    type,
    title: clip(title, 200),
    description: clip(description, 1000),
    link,
    actor: actor ? { id: actor._id, name: actor.name || actor.email || "" } : { id: null, name: "" },
    readBy: actor ? [actor._id] : [],
  };
  return Notification.create(doc).catch((err) => {
    console.error(`Failed to store "${type}" notification:`, err.message);
  });
}

// "Priya" (or "An admin"), for describing admin actions
export const actorName = (user) => user?.name || user?.email || "An admin";
