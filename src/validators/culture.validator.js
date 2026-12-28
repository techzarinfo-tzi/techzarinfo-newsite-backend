import { body } from "express-validator";
import { requiredText, optionalText, mongoId } from "./common.js";

// Multipart forms send booleans as text: "true"/"false" (or "1"/"0")
const published = body("published")
  .optional({ values: "null" })
  .isIn(["true", "false", "1", "0", true, false])
  .withMessage("published must be true or false");

// The album: the title (heading) the photo appears under on the Culture page. Required for new
// photos (a photo without one isn't shown on the site); on edit it may be left out (e.g. the admin
// panel's publish/unpublish shortcut), but not cleared.
const requiredAlbum = requiredText("album", "Please choose or create a title", 100);
const optionalAlbum = body("album")
  .optional({ values: "undefined" })
  .isString()
  .withMessage("album must be text")
  .bail()
  .trim()
  .notEmpty()
  .withMessage("Please choose or create a title")
  .bail()
  .isLength({ max: 100 })
  .withMessage("album must be at most 100 characters");

// `title` is the photo's own description (its alt text on the site)
export const create = [requiredText("title", "Description is required", 200), requiredAlbum, published];

// Several photos under one album; the description is optional (defaults to the album's title)
export const createMany = [requiredAlbum, optionalText("title", 200).trim(), published];

export const update = [mongoId("id"), requiredText("title", "Description is required", 200), optionalAlbum, published];

export const byId = [mongoId("id")];
