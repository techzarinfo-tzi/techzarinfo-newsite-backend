import fs from "node:fs";
import path from "node:path";
import { matchedData } from "express-validator";
import config from "../config/index.js";
import CulturePhoto from "../models/CulturePhoto.js";
import { discardUpload, discardUploads } from "../middleware/upload.js";
import asyncHandler from "../utils/asyncHandler.js";
import { actorName, notify } from "../services/notification.service.js";
import { refreshWebsite } from "../services/website.service.js";

const newestFirst = { _id: -1 };

const toBool = (value) => value === true || value === "true" || value === "1";

const deleteImage = (filename) => {
  if (!filename) return;
  // basename() keeps a bad DB value from pointing outside the uploads folder
  fs.unlink(path.join(config.paths.uploads, path.basename(filename)), () => {});
};

// Admin: add a photo (published unless sent as a draft)
export const create = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(200).json({ message: "Image is required", status: 0 });
  }
  const data = matchedData(req, { locations: ["body"] });
  const photo = await CulturePhoto.create({
    title: data.title,
    album: data.album,
    image: req.file.filename,
    published: data.published === undefined ? true : toBool(data.published),
  });
  refreshWebsite("culture");
  notify({
    type: "culture",
    title: photo.published ? "Culture photo published" : "Culture photo saved as draft",
    description: `${actorName(req.user)} added "${photo.title}"`,
    link: "/culture",
    actor: req.user,
  });
  return res.status(200).json({ message: "Photo saved successfully", status: 1 });
});

// Admin: several photos at once under one album (title), with one notification. Each photo's
// description defaults to the album's title.
export const createMany = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];
  if (!files.length) {
    return res.status(200).json({ message: "Please choose at least one image", status: 0 });
  }
  const data = matchedData(req, { locations: ["body"] });
  const published = data.published === undefined ? true : toBool(data.published);
  let photos;
  try {
    photos = await CulturePhoto.insertMany(
      files.map((file) => ({ title: data.title || data.album, album: data.album, image: file.filename, published }))
    );
  } catch (err) {
    discardUploads(files);
    throw err;
  }
  refreshWebsite("culture");
  const count = `${photos.length} ${photos.length === 1 ? "photo" : "photos"}`;
  notify({
    type: "culture",
    title: published ? "Culture photos published" : "Culture photos saved as drafts",
    description: `${actorName(req.user)} added ${count} to "${data.album}"`,
    link: "/culture",
    actor: req.user,
  });
  return res.status(200).json({ message: `${count} saved successfully`, status: 1, data: { count: photos.length } });
});

// Admin: edit the title / album / published state; the image is only replaced when a new file is uploaded
export const update = asyncHandler(async (req, res) => {
  const photo = await CulturePhoto.findById(req.params.id);
  if (!photo) {
    discardUpload(req.file);
    return res.status(404).json({ message: "Photo not found", status: 0 });
  }
  const data = matchedData(req, { locations: ["body"] });
  const oldImage = photo.image;
  const wasPublished = photo.published;
  photo.title = data.title;
  // Only changed when the form sends it, so older clients can't clear it by accident
  if (data.album !== undefined) photo.album = data.album;
  if (data.published !== undefined) photo.published = toBool(data.published);
  if (req.file) photo.image = req.file.filename;
  await photo.save();
  refreshWebsite("culture");
  if (req.file && oldImage !== photo.image) deleteImage(oldImage);
  const change = wasPublished === photo.published ? "updated" : photo.published ? "published" : "unpublished";
  notify({
    type: "culture",
    title: `Culture photo ${change}`,
    description: `${actorName(req.user)} ${change} "${photo.title}"`,
    link: "/culture",
    actor: req.user,
  });
  return res.status(200).json({ message: "Photo updated successfully", status: 1 });
});

// Admin: every photo, drafts included
export const listAll = asyncHandler(async (req, res) => {
  const data = await CulturePhoto.find().sort(newestFirst);
  return res.status(200).json(data);
});

export const remove = asyncHandler(async (req, res) => {
  const photo = await CulturePhoto.findByIdAndDelete(req.params.id);
  if (!photo) {
    return res.status(404).json({ status: 0, message: "Not found" });
  }
  refreshWebsite("culture");
  deleteImage(photo.image);
  notify({
    type: "culture",
    title: "Culture photo deleted",
    description: `${actorName(req.user)} deleted "${photo.title}"`,
    link: "/culture",
    actor: req.user,
  });
  return res.status(200).json({ status: 1, message: "deleted Successfully" });
});

// Public (the website's Culture page): published photos only, newest first, public fields only
export const listPublished = asyncHandler(async (req, res) => {
  const data = await CulturePhoto.find({ published: true }).sort(newestFirst).select("title album image createdAt");
  return res.status(200).json(data);
});
