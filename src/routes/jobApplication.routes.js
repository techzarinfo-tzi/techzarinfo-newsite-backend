import { Router } from "express";
import * as applications from "../controllers/jobApplication.controller.js";
import * as rules from "../validators/jobApplication.validator.js";
import validate from "../middleware/validate.js";
import { verifyToken } from "../middleware/auth.js";
import { formLimiter } from "../middleware/rateLimiters.js";
import { resumeUpload } from "../middleware/resumeUpload.js";

const router = Router();

// Website: the Careers page's application form
router.post("/store-job-application", formLimiter, resumeUpload, rules.submit, validate, applications.submit);

// Admin panel
router.get("/job-applications", verifyToken, rules.list, validate, applications.list);
router.get("/job-applications/notifications", verifyToken, applications.notifications);
router.post("/job-applications/mark-read", verifyToken, applications.markAllViewed);
router.get("/job-applications/:id", verifyToken, rules.byId, validate, applications.getById);
router.get("/job-applications/:id/resume", verifyToken, rules.byId, validate, applications.downloadResume);
router.post("/job-applications/:id/status", verifyToken, rules.setStatus, validate, applications.setStatus);
router.post("/job-applications/:id/delete", verifyToken, rules.byId, validate, applications.remove);

export default router;
