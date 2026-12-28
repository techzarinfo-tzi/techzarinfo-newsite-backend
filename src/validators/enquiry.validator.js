import { body } from "express-validator";
import { requiredText, optionalText, email } from "./common.js";

const MESSAGE_MAX = 5000;

export const contact = [
  requiredText("name", "Name is required", 100),
  email(),
  body("phone", "Phone number is required")
    .isString()
    .bail()
    .trim()
    .isLength({ min: 5, max: 15 })
    .withMessage("Phone no. must be between 5 and 15 characters"),
  requiredText("country", "Country is required", 100),
  requiredText("service", "Service is required", 200),
  requiredText("message", "Message is required", MESSAGE_MAX),
];

// The pop-up and page lead forms. The message is optional here (lead forms such as the fleet
// page's have no message box); any other fields they send are kept as extra details (see
// utils/extraFields.js).
export const contactPopup = [
  requiredText("name", "Name is required", 100),
  email(),
  requiredText("phone", "Mobile number is required", 20),
  requiredText("service", "Service is required", 200),
  optionalText("message", MESSAGE_MAX).trim(),
];

export const hireDeveloper = [
  requiredText("name", "Full Name is required", 100)
    .isLength({ min: 6 })
    .withMessage("Full Name must be at least 6 chars long"),
  email(),
  body("phone", "Phone number is required")
    .isString()
    .bail()
    .trim()
    .isLength({ min: 10, max: 10 })
    .withMessage("Phone no. must be 10 digits"),
  requiredText("company", "Company / Organization is required", 200),
  requiredText("message", "Message is required", MESSAGE_MAX),
];
