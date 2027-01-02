import type { MetadataRoute } from "next";
import { SKILL_IDS } from "@/features/challenges/skills";
import { APP_URL } from "@/lib/app-url";

/** Only pages that open without an account. Profiles are left out: people share those themselves. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/guide", ...SKILL_IDS.map((skill) => `/guide/${skill}`), "/privacy"].map((path) => ({ url: `${APP_URL}${path}` }));
}
