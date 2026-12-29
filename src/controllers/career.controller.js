import Career from "../models/Career.js";
import asyncHandler from "../utils/asyncHandler.js";
import { actorName, notify } from "../services/notification.service.js";
import { refreshWebsite } from "../services/website.service.js";

// The optional job-card tags; a field left out of the request is left unchanged on update.
const tagFields = (body) => {
  const tags = {};
  for (const key of ["experience", "workMode", "employmentType"]) {
    if (typeof body[key] === "string") tags[key] = body[key].trim();
  }
  return tags;
};

export const create = asyncHandler(async (req, res) => {
  const { title, message } = req.body;
  const career = await Career.create({ title, message, ...tagFields(req.body) });
  refreshWebsite("careers");
  notify({
    type: "career",
    title: "Job opening published",
    description: `${actorName(req.user)} published "${career.title}"`,
    link: "/careers",
    actor: req.user,
  });
  return res.status(200).json({
    message: "Your post saved successfully",
    status: 1,
  });
});

export const list = asyncHandler(async (req, res) => {
  const data = await Career.find().sort({ _id: -1 });
  return res.json(data);
});

export const getById = asyncHandler(async (req, res) => {
  const career = await Career.findById(req.params.id);
  if (!career) return res.status(404).json({ status: 0 });
  return res.json(career);
});

export const update = asyncHandler(async (req, res) => {
  const { title, message } = req.body;
  const career = await Career.findByIdAndUpdate(
    req.params.id,
    { $set: { title, message, ...tagFields(req.body) } },
    { runValidators: true }
  );
  if (!career) {
    return res.status(404).json({ message: "Career not found", status: 0 });
  }
  refreshWebsite("careers");
  notify({
    type: "career",
    title: "Job opening updated",
    description: `${actorName(req.user)} updated "${title}"`,
    link: "/careers",
    actor: req.user,
  });
  return res.status(200).json({
    message: "Your post saved successfully",
    status: 1,
  });
});

export const remove = asyncHandler(async (req, res) => {
  const career = await Career.findByIdAndDelete(req.params.careers_id);
  if (!career) {
    return res.status(404).json({ status: 0, message: "Not found" });
  }
  refreshWebsite("careers");
  notify({
    type: "career",
    title: "Job opening deleted",
    description: `${actorName(req.user)} deleted "${career.title}"`,
    link: "/careers",
    actor: req.user,
  });
  return res.status(200).json({ status: 1, message: "deleted Successfully" });
});
