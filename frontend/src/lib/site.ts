// Sayt darajasidagi sozlamalar (konteyner muhit o‘zgaruvchilaridan, runtime'da o‘qiladi)
import type { Metadata } from "next";
import { LANGS, translate, type Lang } from "@/i18n/core";

export const SITE_URL = (process.env.SITE_URL || "https://iq.coffee-nap.uz").replace(/\/+$/, "");

/** Aloqa uchun e-pochta (CONTACT_EMAIL). Bo‘sh bo‘lsa sahifada faqat Telegram ko‘rsatiladi. */
export function contactEmail(): string | null {
  const v = process.env.CONTACT_EMAIL?.trim();
  return v && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? v : null;
}

/** AdSense publisher ID (ADSENSE_CLIENT=ca-pub-…16 raqam). Noto‘g‘ri yoki bo‘sh bo‘lsa – null, hech narsa yuklanmaydi. */
export function adsenseClient(): string | null {
  const v = process.env.ADSENSE_CLIENT?.trim();
  return v && /^ca-pub-\d{16}$/.test(v) ? v : null;
}

export type AdPlacement = "home_top" | "home_mid" | "home_bottom" | "result_top" | "result_bottom" | "content";

/** Reklama bloki ID'si: ADSENSE_SLOT_HOME_TOP / _HOME_MID / _HOME_BOTTOM / _RESULT_TOP / _RESULT_BOTTOM / _CONTENT
 *  (AdSense kabinetidagi ad unit raqami). Bo‘sh bo‘lsa blok umuman chizilmaydi. */
export function adsenseSlot(placement: AdPlacement): string | null {
  const v = process.env[`ADSENSE_SLOT_${placement.toUpperCase()}`]?.trim();
  return v && /^\d{6,20}$/.test(v) ? v : null;
}

const OG_LOCALE: Record<Lang, string> = { uz: "uz_UZ", ru: "ru_RU", en: "en_US" };

/** Sahifa uchun SEO: canonical, hreflang, Open Graph, Twitter */
export function pageMetadata(lang: Lang, path: string, title: string, description: string): Metadata {
  const brand = translate(lang, "common.brand");
  if (path !== "/") title = `${title} — ${brand}`;
  const images = [{ url: "/opengraph-image", width: 1200, height: 630, alt: brand }];
  const languages: Record<string, string> = { "x-default": path };
  for (const l of LANGS) languages[l] = `${path}?lang=${l}`;
  return {
    title,
    description,
    alternates: { canonical: path, languages },
    openGraph: {
      type: "website",
      url: path,
      siteName: brand,
      title,
      description,
      locale: OG_LOCALE[lang],
      alternateLocale: LANGS.filter((l) => l !== lang).map((l) => OG_LOCALE[l]),
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
