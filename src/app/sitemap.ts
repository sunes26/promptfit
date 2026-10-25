import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/jsonld";
import { getCanonicalUrls } from "@/lib/seo/urls";

export default function sitemap(): MetadataRoute.Sitemap {
  return getCanonicalUrls().map((u) => ({
    url: absoluteUrl(u.path),
    lastModified: u.lastModified,
    changeFrequency: u.changeFrequency,
    priority: u.priority,
  }));
}
