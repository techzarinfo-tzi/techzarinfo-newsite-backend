import { Router } from "express";
import { query } from "express-validator";
import * as notifications from "../controllers/notification.controller.js";
import { mongoId } from "../validators/common.js";
import validate from "../middleware/validate.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();

// Admin panel only
router.get(
  "/notifications",
  verifyToken,
  query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("limit must be 1-50"),
  query("before").optional().isMongoId().withMessage("Invalid before id"),
  query("unread").optional().isIn(["0", "1"]).withMessage("unread must be 0 or 1"),
  validate,
  notifications.list
);
router.post("/notifications/read-all", verifyToken, notifications.markAllRead);
router.post("/notifications/:id/read", verifyToken, mongoId("id"), validate, notifications.markRead);

export default router;
