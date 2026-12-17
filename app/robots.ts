import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/payments/config";

export default function robots(): MetadataRoute.Robots {
  const raw = getAppUrl();
  const base = (raw.startsWith("http") ? raw : "https://nocturna.live").replace(
    /\/$/,
    ""
  );

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin/", "/organizador/", "/staff/"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base.replace(/^https?:\/\//, ""),
  };
}
