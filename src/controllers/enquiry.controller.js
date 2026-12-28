import { matchedData } from "express-validator";
import Contact from "../models/Contact.js";
import Hire from "../models/Hire.js";
import { sendEnquiry } from "../services/mail.service.js";
import { actorName, notify } from "../services/notification.service.js";
import asyncHandler from "../utils/asyncHandler.js";
import extraFields, { fieldLabel } from "../utils/extraFields.js";

// Emails sales (with a copy to the visitor), stores the enquiry and notifies the admin panel.
// keepExtras: also keep any fields the form sent beyond the validated ones, as `details` (see
// utils/extraFields.js), so new forms can send new fields without a backend change.
const handleEnquiry = ({ Model, subject, template, notification, keepExtras = false }) =>
  asyncHandler(async (req, res) => {
    const data = matchedData(req, { locations: ["body"] });
    const details = keepExtras ? extraFields(req.body, Object.keys(data)) : {};
    if (Object.keys(details).length) data.details = details;
    const detailsList = Object.entries(details).map(([key, value]) => ({ label: fieldLabel(key), value }));

    try {
      await sendEnquiry({ subject, template, context: { ...data, detailsList } });
    } catch (err) {
      console.error(`Failed to send "${subject}" email:`, err.message);
      return res.status(200).json({
        message: "We couldn't send your request, please try again later",
        status: 0,
      });
    }

    await Model.create(data);
    if (notification) notify(notification(data));
    return res.status(200).json({
      message: "Your request sent successfully",
      status: 1,
    });
  });

const listAll = (Model) =>
  asyncHandler(async (req, res) => {
    const data = await Model.find().sort({ _id: -1 });
    return res.json(data);
  });

const remove = (Model, idParam, notification) =>
  asyncHandler(async (req, res) => {
    const doc = await Model.findByIdAndDelete(req.params[idParam]);
    if (!doc) {
      return res.status(404).json({ status: 0, message: "Not found" });
    }
    if (notification) {
      const { type, label, link } = notification;
      notify({
        type,
        title: `${label} deleted`,
        description: `${actorName(req.user)} deleted the ${label.toLowerCase()} from ${doc.name || doc.email || "a visitor"}`,
        link,
        actor: req.user,
      });
    }
    return res.status(200).json({ status: 1, message: "deleted Successfully" });
  });

const who = (data) => [data.name, data.email].filter(Boolean).join(" · ");

export const submitContact = handleEnquiry({
  Model: Contact,
  subject: "CONTACT US",
  template: "contact",
  keepExtras: true,
  notification: (data) => ({
    type: "contact",
    title: "New contact enquiry",
    description: [who(data), data.service].filter(Boolean).join(" · "),
    link: "/enquiries",
  }),
});
export const submitHireDeveloper = handleEnquiry({
  Model: Hire,
  subject: "HIRE A DEVELOPER",
  template: "hire-a-developer",
  // No admin panel notification: Hire a Developer requests aren't shown in the admin panel
  // (the request is still emailed and stored).
});
export const listContacts = listAll(Contact);
export const deleteContact = remove(Contact, "con_id", { type: "contact", label: "Contact enquiry", link: "/enquiries" });
export const listHires = listAll(Hire);
export const deleteHire = remove(Hire, "dev_id");
