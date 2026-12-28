import { requiredText, optionalText, mongoId } from "./common.js";

const MESSAGE_MAX = 100000;
const TAG_MAX = 40;

// Optional job-card tags (experience, work mode, employment type)
const tags = [
  optionalText("experience", TAG_MAX),
  optionalText("workMode", TAG_MAX),
  optionalText("employmentType", TAG_MAX),
];

export const create = [
  requiredText("title", "title is required", 300),
  requiredText("message", "Message is required", MESSAGE_MAX),
  ...tags,
];

export const update = [
  mongoId("id"),
  requiredText("title", "title is required", 300)
    .isLength({ min: 6 })
    .withMessage("Title must be at least 6 chars long"),
  requiredText("message", "Message is required", MESSAGE_MAX),
  ...tags,
];

export const getById = [mongoId("id")];
export const remove = [mongoId("careers_id")];
