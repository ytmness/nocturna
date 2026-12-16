import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/payments/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const raw = getAppUrl();
  const base = (raw.startsWith("http") ? raw : "https://nocturna.live").replace(
    /\/$/,
    ""
  );

  const paths = [
    "",
    "/como-funciona",
    "/organizadores",
    "/faq",
    "/explorar",
    "/galeria",
    "/register",
    "/login",
  ];

  const now = new Date();
  return paths.map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: now,
    changeFrequency: path === "" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.7,
  }));
}
