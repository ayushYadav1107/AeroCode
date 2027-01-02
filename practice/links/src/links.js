const SAFE_SCHEMES = ["http:", "https:", "mailto:"];
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };

const escapeHtml = (text) => text.replace(/[&<>"]/g, (char) => ESCAPES[char]);

/** A full address for what someone typed, or null if it can't be trusted. */
export function safeHref(input) {
  const text = input.trim();
  if (text === "") return null;

  // "example.com/pricing" is a link too, just without the https.
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(text);
  const url = URL.parse(hasScheme ? text : `https://${text}`);
  if (!url || !SAFE_SCHEMES.includes(url.protocol)) return null;
  return url.href;
}

/** The page to open after signing in. Anything outside this site is ignored. */
export function returnPath(next, fallback = "/") {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  // Browsers read both of these as the address of another site.
  if (next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

/** An <a> tag. Without a safe address, only the label is left. */
export function linkTag(input, label, site) {
  const href = safeHref(input);
  const text = escapeHtml(label || input);
  if (href === null) return text;

  const isOurs = new URL(href).origin === new URL(site).origin;
  const rel = isOurs ? "" : ' rel="nofollow noopener"';
  return `<a href="${escapeHtml(href)}"${rel}>${text}</a>`;
}
