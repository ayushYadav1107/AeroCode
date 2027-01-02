// Vercel fills in the second one by itself, so NEXT_PUBLIC_APP_URL is only needed elsewhere.
const { NEXT_PUBLIC_APP_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env;

/** The site's public address, for links that leave it: share pictures, robots.txt, the sitemap. */
export const APP_URL =
  NEXT_PUBLIC_APP_URL ??
  (VERCEL_PROJECT_PRODUCTION_URL ? `https://${VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
