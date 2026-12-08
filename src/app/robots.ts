import type { MetadataRoute } from "next";
import { IS_DRAFT, SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  if (IS_DRAFT) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/termin"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
