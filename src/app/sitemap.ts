import type { MetadataRoute } from "next";

// The only public page. Everything else is behind sign-in.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "https://eccp.empowrcic.org", changeFrequency: "monthly", priority: 1 }];
}
