import type { MetadataRoute } from "next";
import { LANGS } from "@/i18n/core";
import { SITE_URL } from "@/lib/site";

// SITE_URL konteyner muhitidan runtime'da o‘qiladi (build paytida emas)
export const dynamic = "force-dynamic";

const PAGES: Array<{ path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }> = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
  { path: "/verify", priority: 0.4, changeFrequency: "yearly" },
  { path: "/privacy-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms-of-service", priority: 0.3, changeFrequency: "yearly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({
    url: `${SITE_URL}${p.path}`,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
    alternates: {
      languages: Object.fromEntries(LANGS.map((l) => [l, `${SITE_URL}${p.path}?lang=${l}`])),
    },
  }));
}
