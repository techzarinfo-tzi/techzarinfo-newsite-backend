import mongoose from "mongoose";
import { matchedData } from "express-validator";
import ErpEstimate from "../models/ErpEstimate.js";
import { sendEnquiry } from "../services/mail.service.js";
import { actorName, notify } from "../services/notification.service.js";
import asyncHandler from "../utils/asyncHandler.js";

// A resend of the same answers by the same person within this window counts as the same request
const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

const sameSet = (a = [], b = []) => a.length === b.length && a.every((v) => b.includes(v));

// Website: the ERP cost estimator. Stored first (so a request is never lost to an email hiccup),
// then the admin panel is notified and sales gets an email (with a copy to the visitor), both
// best effort. Answers { status: 1, data: { duplicate } }: duplicate is true when this exact
// request was already received (same form submission, or the same person sending the same
// answers again within a day), in which case nothing new is stored or sent.
export const submit = asyncHandler(async (req, res) => {
  const data = matchedData(req, { locations: ["body"] });
  const fields = {
    submissionId: data.submissionId || undefined,
    industry: data.industry,
    modules: data.modules,
    features: data.features,
    name: data.name,
    email: data.email,
    phoneCode: data.phoneCode || "",
    phone: data.phone,
    country: data.country,
    page: data.page || "",
  };

  const duplicate = () => res.status(200).json({ status: 1, message: "Already received", data: { duplicate: true } });

  if (fields.submissionId && (await ErpEstimate.exists({ submissionId: fields.submissionId }))) return duplicate();
  const recent = await ErpEstimate.find({
    email: fields.email,
    industry: fields.industry,
    // trusted(): the app enables sanitizeFilter (config/db.js); the date is computed here
    createdAt: mongoose.trusted({ $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) }),
  })
    .select("modules features")
    .lean();
  if (recent.some((r) => sameSet(r.modules, fields.modules) && sameSet(r.features, fields.features))) return duplicate();

  let estimate;
  try {
    estimate = await ErpEstimate.create(fields);
  } catch (err) {
    // The same submission arriving twice at once: the unique index lets only one through
    if (err.code === 11000) return duplicate();
    throw err;
  }

  notify({
    type: "erp_estimate",
    title: "New ERP cost estimate request",
    description: `${fields.name} · ${fields.industry} · ${fields.modules.length} module${fields.modules.length === 1 ? "" : "s"}, ${fields.features.length} feature${fields.features.length === 1 ? "" : "s"}`,
    link: `/erp-estimates?view=${estimate._id}`,
  });

  sendEnquiry({
    subject: "ERP COST ESTIMATE REQUEST",
    template: "erp-estimate",
    context: {
      ...fields,
      phoneFull: [fields.phoneCode, fields.phone].filter(Boolean).join(" "),
      modulesText: fields.modules.join(", "),
      featuresText: fields.features.join(", "),
    },
  }).catch((err) => console.error('Failed to send "ERP COST ESTIMATE REQUEST" email:', err.message));

  return res.status(200).json({ status: 1, message: "Your request sent successfully", data: { duplicate: false } });
});

// Admin: every request, newest first
export const list = asyncHandler(async (req, res) => {
  const data = await ErpEstimate.find().sort({ _id: -1 }).lean();
  return res.json({ status: 1, data });
});

export const getById = asyncHandler(async (req, res) => {
  const estimate = await ErpEstimate.findById(req.params.id).lean();
  if (!estimate) return res.status(404).json({ status: 0, message: "Request not found" });
  return res.json({ status: 1, data: estimate });
});

export const setStatus = asyncHandler(async (req, res) => {
  const estimate = await ErpEstimate.findByIdAndUpdate(
    req.params.id,
    { $set: { status: req.body.status } },
    { new: true, runValidators: true }
  );
  if (!estimate) return res.status(404).json({ status: 0, message: "Request not found" });
  notify({
    type: "erp_estimate",
    title: "ERP estimate status updated",
    description: `${actorName(req.user)} moved ${estimate.name}'s request to "${estimate.status}"`,
    link: `/erp-estimates?view=${estimate._id}`,
    actor: req.user,
  });
  return res.json({ status: 1, message: "Status updated", data: estimate });
});

export const remove = asyncHandler(async (req, res) => {
  const estimate = await ErpEstimate.findByIdAndDelete(req.params.id);
  if (!estimate) return res.status(404).json({ status: 0, message: "Not found" });
  notify({
    type: "erp_estimate",
    title: "ERP estimate request deleted",
    description: `${actorName(req.user)} deleted ${estimate.name}'s request`,
    link: "/erp-estimates",
    actor: req.user,
  });
  return res.json({ status: 1, message: "deleted Successfully" });
});
