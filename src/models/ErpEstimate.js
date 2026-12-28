import mongoose from "mongoose";

// The ERP page's "What Would Your ERP Cost for Your Business?" estimator. The answer options
// mirror the website form (techzarinfo-newsite-frontend/src/components/erp/ErpCostEstimator.js),
// which sends the visible labels; keep both lists in step when one changes.
export const ERP_INDUSTRIES = ["Manufacturing", "Construction", "Retail & E-commerce", "Healthcare", "Real Estate", "Other"];
export const ERP_MODULES = ["CRM", "HRMS", "Payroll", "Accounting & Finance", "Manufacturing", "Other"];
export const ERP_FEATURES = [
  "AI Powered Intelligence",
  "Alerts & notifications",
  "Automated reports",
  "Task assignment",
  "Multi-location management",
  "Custom Features",
];
// Where a request is in follow-up; set by admins in the admin panel
export const ERP_ESTIMATE_STATUSES = ["new", "contacted", "quoted", "closed"];

const erpEstimateSchema = new mongoose.Schema(
  {
    // Made once per filled-in form on the website, so a double click or a retry is stored once
    submissionId: { type: String, trim: true, default: undefined },
    industry: { type: String, enum: ERP_INDUSTRIES, required: true },
    modules: { type: [{ type: String, enum: ERP_MODULES }], default: [] },
    features: { type: [{ type: String, enum: ERP_FEATURES }], default: [] },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phoneCode: { type: String, trim: true, default: "" },
    phone: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    // The website page it was sent from (the estimator could appear on more than one page)
    page: { type: String, trim: true, default: "" },
    status: { type: String, enum: ERP_ESTIMATE_STATUSES, default: "new", index: true },
  },
  { timestamps: true }
);

// Unique only when present (older or scripted requests may have none)
erpEstimateSchema.index({ submissionId: 1 }, { unique: true, partialFilterExpression: { submissionId: { $type: "string" } } });
erpEstimateSchema.index({ email: 1, createdAt: -1 });

const ErpEstimate = mongoose.model("ErpEstimate", erpEstimateSchema);

export default ErpEstimate;
