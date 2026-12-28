import mongoose from "mongoose";

// Where an application is in the hiring process; set by admins in the admin panel.
export const APPLICATION_STATUSES = ["new", "reviewing", "shortlisted", "interview", "hired", "rejected"];

const jobApplicationSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    // The job title as the applicant saw it, kept even if the opening is later edited or deleted
    position: { type: String, required: true, trim: true },
    // The opening applied for (none for a general application)
    career: { type: mongoose.Schema.Types.ObjectId, ref: "Career", default: null },
    resume: {
      // Random name on disk, in config.paths.resumes (never public)
      storedName: { type: String, required: true },
      // The applicant's own file name, used for the download
      originalName: { type: String, required: true },
      mimeType: { type: String, required: true },
      size: { type: Number, required: true },
    },
    status: { type: String, enum: APPLICATION_STATUSES, default: "new", index: true },
    // When an admin first opened it; null drives the admin panel's notifications
    viewedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

const JobApplication = mongoose.model("JobApplication", jobApplicationSchema);

export default JobApplication;
