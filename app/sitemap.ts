import type { MetadataRoute } from "next";
import { site } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${site}/`, images: [`${site}/hero/portrait-1760.avif`, `${site}/about/card.avif`] }, ...["about", "projects", "architecture", "resources"].map((page) => ({ url: `${site}/${page}` }))];
}
