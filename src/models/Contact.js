import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    country: {
      type: String,
    },
    service: {
      type: String,
      required: true,
    },
    message: {
      type: String,
    },
    // Any other fields the form sent (company, fleet size, page...), as field name -> text, in the
    // order they were sent. See utils/extraFields.js.
    details: {
      type: Map,
      of: String,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

const Contact = mongoose.model("Contact", contactSchema);

export default Contact;
