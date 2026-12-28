import { body } from "express-validator";
import { requiredText, email, mongoId } from "./common.js";
import { ERP_ESTIMATE_STATUSES, ERP_FEATURES, ERP_INDUSTRIES, ERP_MODULES } from "../models/ErpEstimate.js";

// One or more answers, each one of the allowed options (and no repeats)
const choices = (field, options, label) =>
  body(field)
    .isArray({ min: 1, max: options.length })
    .withMessage(`Please choose at least one ${label}`)
    .bail()
    .custom((values) => values.every((v) => options.includes(v)) && new Set(values).size === values.length)
    .withMessage(`Invalid ${label} selection`);

// Website: the estimator form. Messages match the form's own checks (field paths match its fields,
// so the form shows each message next to the right input).
export const submit = [
  body("submissionId").optional({ values: "falsy" }).isUUID().withMessage("Invalid submission id"),
  body("industry").isIn(ERP_INDUSTRIES).withMessage("Please choose your industry"),
  choices("modules", ERP_MODULES, "module"),
  choices("features", ERP_FEATURES, "feature"),
  requiredText("name", "Name is required", 100),
  email({ gmail_remove_dots: false }),
  body("phoneCode")
    .optional({ values: "falsy" })
    .isString()
    .bail()
    .matches(/^\+\d{1,4}$/)
    .withMessage("Invalid country code"),
  body("phone", "Phone number is required")
    .isString()
    .bail()
    .customSanitizer((v) => v.replace(/[\s-]/g, ""))
    .notEmpty()
    .bail()
    .matches(/^\d{6,15}$/)
    .withMessage("Phone number must be 6 to 15 digits"),
  requiredText("country", "Country is required", 100),
  body("page").optional({ values: "falsy" }).isString().bail().trim().isLength({ max: 200 }),
];

// Admin panel
export const byId = [mongoId("id")];
export const setStatus = [mongoId("id"), body("status").isIn(ERP_ESTIMATE_STATUSES).withMessage("Invalid status")];
