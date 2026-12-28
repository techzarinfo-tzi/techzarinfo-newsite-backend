import { Router } from "express";
import * as estimates from "../controllers/erpEstimate.controller.js";
import * as rules from "../validators/erpEstimate.validator.js";
import validate from "../middleware/validate.js";
import { verifyToken } from "../middleware/auth.js";
import { formLimiter } from "../middleware/rateLimiters.js";

const router = Router();

// Website: the ERP page's cost estimator
router.post("/erp-estimate", formLimiter, rules.submit, validate, estimates.submit);

// Admin panel
router.get("/erp-estimates", verifyToken, estimates.list);
router.get("/erp-estimates/:id", verifyToken, rules.byId, validate, estimates.getById);
router.post("/erp-estimates/:id/status", verifyToken, rules.setStatus, validate, estimates.setStatus);
router.post("/erp-estimates/:id/delete", verifyToken, rules.byId, validate, estimates.remove);

export default router;
