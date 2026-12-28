import mongoose from "mongoose";

const careerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
    },
    // Optional tags shown on the website's job cards, e.g. "1-3 yrs", "On-site", "Full Time".
    // Openings saved before these existed simply have none.
    experience: {
      type: String,
      trim: true,
      default: "",
    },
    workMode: {
      type: String,
      trim: true,
      default: "",
    },
    employmentType: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Career = mongoose.model("Career", careerSchema);

export default Career;
