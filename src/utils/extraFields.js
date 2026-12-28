// Extra form fields: anything a website form posts beyond the fields its validator knows. They are
// kept (as text) so a new form can send new fields without a backend change, and shown in the
// admin panel and the enquiry email.
//
// Only safe, simple values are kept: keys must look like a field name (a letter first, then
// letters, digits, spaces, "_" or "-"; so never "$..." or "a.b", which MongoDB treats specially,
// nor "__proto__"); values must be text, numbers, booleans, or lists of those (joined with ", ").
// Objects, empty values and anything past the limits are dropped.

const KEY_PATTERN = /^[A-Za-z][A-Za-z0-9 _-]{0,59}$/;
const MAX_FIELDS = 25;
const MAX_VALUE = 2000;

const toText = (value) => {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    return value
      .map((v) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : ""))
      .filter(Boolean)
      .join(", ");
  }
  return "";
};

/**
 * The fields in `body` that aren't in `known`, cleaned, in the order they were sent.
 * @param {object} body The request body.
 * @param {Iterable<string>} known Field names already handled (validated) by the route.
 * @returns {Record<string, string>} Plain object of field name -> text (empty when none).
 */
export default function extraFields(body, known) {
  const skip = new Set(known);
  const extras = {};
  if (!body || typeof body !== "object") return extras;

  let count = 0;
  for (const [key, raw] of Object.entries(body)) {
    if (count >= MAX_FIELDS) break;
    if (skip.has(key) || !KEY_PATTERN.test(key)) continue;
    const value = toText(raw).slice(0, MAX_VALUE);
    if (!value) continue;
    extras[key] = value;
    count += 1;
  }
  return extras;
}

// "fleetSize" / "fleet_size" / "fleet-size" -> "Fleet size", for emails and the admin panel
export const fieldLabel = (key) => {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
