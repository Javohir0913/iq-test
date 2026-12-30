import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// SITE_URL konteyner muhitidan runtime'da o‘qiladi (build paytida emas)
export const dynamic = "force-dynamic";

// Shaxsiy sahifalar (urinish, natija, kabinet) va API indekslanmaydi.
// Mediapartners-Google (AdSense boti) – hech qanday cheklovsiz.
export default function robots(): MetadataRoute.Robots {
  const disallow = ["/api/", "/admin/", "/test/", "/result/", "/me"];
  return {
    rules: [
      { userAgent: "Mediapartners-Google", allow: "/" },
      { userAgent: "Googlebot", allow: "/", disallow },
      { userAgent: "*", allow: "/", disallow },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
