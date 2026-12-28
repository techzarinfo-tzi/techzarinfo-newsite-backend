import mongoose from "mongoose";

// A photo on the website's Culture page, managed from the admin panel. Only published photos are
// shown on the site; a draft stays in the admin panel until it is published.
const culturePhotoSchema = new mongoose.Schema(
  {
    // Short description of the photo: the admin panel's label and the image's alt text on the site
    title: {
      type: String,
      required: true,
      trim: true,
    },
    // The title (album) the photo belongs to, e.g. "Pongal Celebration 2022": the Culture page
    // shows each one under its own heading, together with the site's own photos of that title.
    // Required for new photos; older photos without one aren't shown on the site.
    album: {
      type: String,
      trim: true,
      default: "",
    },
    // Stored file name in the uploads folder (served from /uploads)
    image: {
      type: String,
      required: true,
    },
    published: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const CulturePhoto = mongoose.model("CulturePhoto", culturePhotoSchema);

export default CulturePhoto;
