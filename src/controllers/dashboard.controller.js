import Career from "../models/Career.js";
import ChatConversation from "../models/ChatConversation.js";
import CulturePhoto from "../models/CulturePhoto.js";
import ErpEstimate from "../models/ErpEstimate.js";
import Contact from "../models/Contact.js";
import Hire from "../models/Hire.js";
import JobApplication from "../models/JobApplication.js";
import Post from "../models/Post.js";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";

export const stats = asyncHandler(async (req, res) => {
  const [users, blogs, careers, contact, developer, chats, applications, culturePhotos, erpEstimates] = await Promise.all(
    [User, Post, Career, Contact, Hire, ChatConversation, JobApplication, CulturePhoto, ErpEstimate].map((Model) =>
      Model.estimatedDocumentCount()
    )
  );

  return res.json({
    usersCount: users,
    blogsCount: blogs,
    careersCount: careers,
    contactCount: contact,
    developerCount: developer,
    chatCount: chats,
    applicationsCount: applications,
    culturePhotosCount: culturePhotos,
    erpEstimatesCount: erpEstimates,
  });
});
