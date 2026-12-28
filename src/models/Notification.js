import mongoose from "mongoose";

// Activity shown in the admin panel's notifications: website submissions (contact and hire
// enquiries, job applications, chatbot conversations) and changes made in the admin panel
// (posts, careers, culture photos, application statuses, admin accounts). Created through
// services/notification.service.js; the AI chatbot service writes the same shape directly.
//
// Read state is per admin: `readBy` holds the ids of the admins who have read it. An admin's
// own actions are created already read by them, so they only notify the other admins.
export const NOTIFICATION_TYPES = [
  "contact",
  "hire",
  "job_application",
  "chat",
  "admin_user",
  "post",
  "career",
  "culture",
  "application_status",
  "erp_estimate",
];

// Kept for 180 days, then removed automatically by MongoDB (TTL index below)
const RETENTION_SECONDS = 180 * 24 * 60 * 60;

const notificationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: NOTIFICATION_TYPES, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, default: "", maxlength: 1000 },
    // Admin panel path to open when the notification is clicked, e.g. "/enquiries"
    link: { type: String, trim: true, default: "" },
    // The admin who made the change (none for website activity)
    actor: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: "Register", default: null },
      name: { type: String, trim: true, default: "" },
    },
    readBy: { type: [mongoose.Schema.Types.ObjectId], default: [] },
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: RETENTION_SECONDS });

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
