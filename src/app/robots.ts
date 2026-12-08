import type { MetadataRoute } from "next";

const SITE_URL = "https://eccp.empowrcic.org";

// Only the home page is public; the coach and staff areas sit behind sign-in,
// so crawlers are kept out of them. AI crawlers are named so answer engines
// may read the public page (GEOHub `geo check`, 2026-12-08).
const AI_CRAWLERS = ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"];
const DISALLOW = ["/api/", "/login", "/dashboard", "/course", "/training", "/my-shifts", "/messages", "/account", "/profile", "/certificate", "/availability", "/management"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: DISALLOW },
      ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: "/", disallow: DISALLOW })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
