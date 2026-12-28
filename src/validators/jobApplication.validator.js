import { body, query } from "express-validator";
import { requiredText, email, mongoId } from "./common.js";
import { APPLICATION_STATUSES } from "../models/JobApplication.js";

export const submit = [
  requiredText("fullName", "Full name is required", 100),
  email(),
  body("phone", "Phone number is required")
    .isString()
    .bail()
    .trim()
    .matches(/^\+?[0-9 -]{5,20}$/)
    .withMessage("Please enter a valid phone number"),
  requiredText("position", "Please select a position", 300),
  body("careerId").optional({ values: "falsy" }).isMongoId().withMessage("Invalid position"),
];

export const list = [
  query("status").optional({ values: "falsy" }).isIn(APPLICATION_STATUSES).withMessage("Invalid status"),
];

export const byId = [mongoId("id")];

export const setStatus = [
  mongoId("id"),
  body("status", "Invalid status").isIn(APPLICATION_STATUSES),
];
