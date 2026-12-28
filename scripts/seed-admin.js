// Creates an admin panel account, or resets the password of an existing one.
//
//   npm run seed:admin -- --email admin@example.com [--password "secret123"] [--name "Admin"]
//
// Values can also come from ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME. Without a password, a strong
// random one is generated and printed once. The email is normalised the same way the login form's
// validator does it, so the account can always be found when logging in.
import "dotenv/config";
import crypto from "node:crypto";
import { parseArgs } from "node:util";
import mongoose from "mongoose";
import validator from "validator";
import User from "../src/models/User.js";

const { values: args } = parseArgs({
  options: {
    email: { type: "string" },
    password: { type: "string" },
    name: { type: "string" },
  },
});

const rawEmail = args.email || process.env.ADMIN_EMAIL;
const name = args.name || process.env.ADMIN_NAME || "Admin";
let password = args.password || process.env.ADMIN_PASSWORD;
const generated = !password;

if (!rawEmail || !validator.isEmail(rawEmail)) {
  console.error('Give a valid email: npm run seed:admin -- --email admin@example.com [--password "..."]');
  process.exit(1);
}
// Same options as the auth validator (validators/auth.validator.js)
const email = validator.normalizeEmail(rawEmail.trim(), { gmail_remove_dots: false });

if (generated) password = crypto.randomBytes(12).toString("base64url");
// Same rule as registering in the admin panel (bcrypt only uses the first 72 bytes)
if (password.length < 8 || Buffer.byteLength(password) > 72) {
  console.error("The password must be between 8 and 72 characters.");
  process.exit(1);
}

if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is not set (see .env).");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
try {
  const hash = await User.hashPassword(password);
  const existing = await User.findOne({ email });
  if (existing) {
    existing.password = hash;
    // A pending reset link would no longer match the new password
    existing.resetPasswordToken = undefined;
    existing.resetPasswordExpires = undefined;
    await existing.save();
    console.log(`Password reset for the existing admin ${email}.`);
  } else {
    await User.create({ name, email, password: hash });
    console.log(`Created admin ${email} (${name}).`);
  }
  if (generated) console.log(`Generated password (shown once, change it after logging in): ${password}`);
} finally {
  await mongoose.disconnect();
}
