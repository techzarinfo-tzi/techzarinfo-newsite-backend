import fs from "node:fs";
import path from "node:path";
import { matchedData } from "express-validator";
import config from "../config/index.js";
import Career from "../models/Career.js";
import JobApplication from "../models/JobApplication.js";
import { discardUpload } from "../middleware/upload.js";
import asyncHandler from "../utils/asyncHandler.js";
import { actorName, notify } from "../services/notification.service.js";

const NOTIFICATION_LIMIT = 8;

// Résumé file on disk; storedName is always our own random name, but basename() keeps a bad
// database value from ever pointing outside the résumé folder.
const resumePath = (application) => path.join(config.paths.resumes, path.basename(application.resume.storedName));

// Public: the Careers page's "Join Our Team" form (multipart, with the "resume" file)
export const submit = asyncHandler(async (req, res) => {
  const { fullName, email, phone, position, careerId } = matchedData(req, { locations: ["body"] });

  // An application for a listed opening is linked to it, under the opening's current title
  let career = null;
  if (careerId) {
    career = await Career.findById(careerId).select("title");
    if (!career) {
      discardUpload(req.file);
      return res.status(200).json({
        status: 0,
        message: "This position is no longer open. Please choose another one.",
      });
    }
  }

  let application;
  try {
    application = await JobApplication.create({
      fullName,
      email,
      phone,
      position: career ? career.title.trim() : position,
      career: career?._id ?? null,
      resume: {
        storedName: req.file.filename,
        originalName: path.basename(req.file.originalname).slice(0, 200),
        mimeType: req.file.verifiedMime,
        size: req.file.size,
      },
    });
  } catch (err) {
    discardUpload(req.file);
    throw err;
  }

  notify({
    type: "job_application",
    title: "New job application",
    description: `${application.fullName} applied for ${application.position}`,
    link: `/job-applications?view=${application._id}`,
  });
  return res.status(200).json({ status: 1, message: "Your application has been submitted successfully" });
});

// Admin: every application, newest first, optionally of one status
export const list = asyncHandler(async (req, res) => {
  const { status } = matchedData(req, { locations: ["query"] });
  const data = await JobApplication.find(status ? { status } : {}).sort({ _id: -1 }).lean();
  return res.json({ status: 1, data });
});

// Admin: new applications no admin has opened yet, for the notification bell
export const notifications = asyncHandler(async (req, res) => {
  const filter = { viewedAt: null };
  const [unread, latest] = await Promise.all([
    JobApplication.countDocuments(filter),
    JobApplication.find(filter)
      .sort({ _id: -1 })
      .limit(NOTIFICATION_LIMIT)
      .select("fullName position createdAt")
      .lean(),
  ]);
  return res.json({ status: 1, data: { unread, latest } });
});

// Admin: marks every unopened application as seen (the bell's "Mark all as read")
export const markAllViewed = asyncHandler(async (req, res) => {
  await JobApplication.updateMany({ viewedAt: null }, { $set: { viewedAt: new Date() } });
  return res.json({ status: 1, message: "All notifications marked as read" });
});

// Admin: one application. Opening it marks it as seen.
export const getById = asyncHandler(async (req, res) => {
  const application = await JobApplication.findById(req.params.id);
  if (!application) return res.status(404).json({ status: 0, message: "Application not found" });
  if (!application.viewedAt) {
    application.viewedAt = new Date();
    await application.save();
  }
  return res.json({ status: 1, data: application });
});

export const setStatus = asyncHandler(async (req, res) => {
  const application = await JobApplication.findByIdAndUpdate(
    req.params.id,
    { $set: { status: req.body.status, viewedAt: new Date() } },
    { new: true, runValidators: true }
  );
  if (!application) return res.status(404).json({ status: 0, message: "Application not found" });
  notify({
    type: "application_status",
    title: "Application status updated",
    description: `${actorName(req.user)} moved ${application.fullName} (${application.position}) to "${application.status}"`,
    link: `/job-applications?view=${application._id}`,
    actor: req.user,
  });
  return res.json({ status: 1, message: "Status updated", data: application });
});

// Admin: the résumé as a download (never rendered inline on this origin)
export const downloadResume = asyncHandler(async (req, res) => {
  const application = await JobApplication.findById(req.params.id).select("resume");
  if (!application) return res.status(404).json({ status: 0, message: "Application not found" });
  const file = resumePath(application);
  if (!fs.existsSync(file)) return res.status(404).json({ status: 0, message: "Resume file not found" });

  res.setHeader("Content-Type", application.resume.mimeType);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, no-store");
  return res.download(file, application.resume.originalName);
});

export const remove = asyncHandler(async (req, res) => {
  const application = await JobApplication.findByIdAndDelete(req.params.id);
  if (!application) return res.status(404).json({ status: 0, message: "Not found" });
  fs.unlink(resumePath(application), () => {});
  notify({
    type: "job_application",
    title: "Job application deleted",
    description: `${actorName(req.user)} deleted ${application.fullName}'s application for ${application.position}`,
    link: "/job-applications",
    actor: req.user,
  });
  return res.json({ status: 1, message: "deleted Successfully" });
});
