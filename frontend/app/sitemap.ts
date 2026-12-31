import type { MetadataRoute } from "next";
import { listDirectoryJournalists, listDirectoryOutlets } from "@/lib/directory";
import { getGraph } from "@/lib/ownership";

const BASE = "https://fourth-estate-index.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticPaths = ["/", "/methodology", "/ownership", "/extension", "/overview", "/vision"];
  const outlets = listDirectoryOutlets().map((o) => `/outlet/${o.slug}`);
  const journalists = listDirectoryJournalists().map((j) => `/journalist/${j.slug}`);
  const ownership = getGraph().entities.map((e) => `/ownership/${e.slug}`);

  return [...staticPaths, ...outlets, ...journalists, ...ownership].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: now,
  }));
}
