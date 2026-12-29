import config from "../config/index.js";

const TIMEOUT_MS = 5000;
let warnedNotConfigured = false;

// Tells the website to drop its cached copy of one kind of content ("posts", "careers" or
// "culture") so the next page load shows the change. Call it after the database write has
// succeeded, without awaiting it: it runs in the background, never throws, and a slow or
// stopped website never delays or fails the admin's save. Without WEBSITE_INTERNAL_URL or
// REVALIDATE_SECRET it does nothing.
export function refreshWebsite(tag) {
  send(tag).catch(() => {});
}

async function send(tag) {
  const { internalUrl, revalidateSecret } = config.website;
  if (!internalUrl || !revalidateSecret) {
    if (!warnedNotConfigured) {
      warnedNotConfigured = true;
      console.warn("[website] WEBSITE_INTERNAL_URL or REVALIDATE_SECRET not set: website cache refresh skipped");
    }
    return;
  }
  try {
    const res = await fetch(`${internalUrl}/api/revalidate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${revalidateSecret}` },
      body: JSON.stringify({ tag }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.error(`[website] refresh of "${tag}" failed: HTTP ${res.status}`);
  } catch (err) {
    // Only the error's name and message: never the request, which carries the secret
    const reason = err?.name === "TimeoutError" ? `no answer within ${TIMEOUT_MS / 1000}s` : `${err?.name}: ${err?.cause?.code || err?.message}`;
    console.error(`[website] refresh of "${tag}" failed: ${reason}`);
  }
}
