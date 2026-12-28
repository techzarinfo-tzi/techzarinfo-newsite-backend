import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import config from "../config/index.js";
import ApiError from "../utils/ApiError.js";
import { discardUpload } from "./upload.js";

// Résumé formats accepted, by extension. The browser's declared type is unreliable for Word
// files, so the extension picks the format and the file's first bytes must then match it.
export const RESUME_TYPES = {
  ".pdf": { mime: "application/pdf", magic: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  ".doc": { mime: "application/msword", magic: [0xd0, 0xcf, 0x11, 0xe0] }, // OLE2 compound file
  ".docx": {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    magic: [0x50, 0x4b, 0x03, 0x04], // ZIP
  },
};

const maxMb = Math.round(config.upload.maxResumeBytes / (1024 * 1024));

fs.mkdirSync(config.paths.resumes, { recursive: true });

const extOf = (file) => path.extname(file.originalname || "").toLowerCase();

const upload = multer({
  storage: multer.diskStorage({
    destination: config.paths.resumes,
    // Never trust the client's filename on disk
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString("hex") + extOf(file)),
  }),
  limits: { fileSize: config.upload.maxResumeBytes, files: 1, fields: 20 },
  fileFilter: (req, file, cb) => {
    if (!RESUME_TYPES[extOf(file)]) {
      return cb(new ApiError(400, "Resume must be a PDF, DOC or DOCX file"));
    }
    cb(null, true);
  },
}).single("resume");

const startsWith = (filePath, bytes) => {
  const buf = Buffer.alloc(bytes.length);
  const fd = fs.openSync(filePath, "r");
  try {
    fs.readSync(fd, buf, 0, bytes.length, 0);
  } finally {
    fs.closeSync(fd);
  }
  return bytes.every((b, i) => buf[i] === b);
};

// Parses the application form and its "resume" file, then checks the file really is the format
// its name says. A failure answers in the same { status: 0, message } shape as the other forms.
export const resumeUpload = (req, res, next) => {
  upload(req, res, (err) => {
    if (err) {
      discardUpload(req.file);
      if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
        return next(new ApiError(400, `Resume must be ${maxMb} MB or smaller`));
      }
      return next(err instanceof multer.MulterError ? new ApiError(400, err.message) : err);
    }
    if (!req.file) return next(new ApiError(400, "Please upload your resume"));

    const type = RESUME_TYPES[extOf(req.file)];
    if (!type || req.file.size === 0 || !startsWith(req.file.path, type.magic)) {
      discardUpload(req.file);
      req.file = undefined;
      return next(new ApiError(400, "Resume must be a valid PDF, DOC or DOCX file"));
    }
    req.file.verifiedMime = type.mime;
    next();
  });
};
