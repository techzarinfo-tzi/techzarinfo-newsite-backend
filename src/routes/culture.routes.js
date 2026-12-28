import { Router } from "express";
import * as culture from "../controllers/culture.controller.js";
import * as rules from "../validators/culture.validator.js";
import validate from "../middleware/validate.js";
import { verifyToken } from "../middleware/auth.js";
import { upload, uploadMany, MAX_BATCH_FILES } from "../middleware/upload.js";

const router = Router();

// Admin (same shape as the blog post routes)
router.post("/store-culture", verifyToken, upload.single("image"), rules.create, validate, culture.create);
// Several photos under one title (album)
router.post("/store-culture-batch", verifyToken, uploadMany.array("images", MAX_BATCH_FILES), rules.createMany, validate, culture.createMany);
router.post("/edit-culture/:id", verifyToken, upload.single("image"), rules.update, validate, culture.update);
router.get("/get-culture-all", verifyToken, culture.listAll);
router.get("/delete-culture/:id", verifyToken, rules.byId, validate, culture.remove);

// Public: the website's Culture page
router.get("/get-culture", culture.listPublished);

export default router;
