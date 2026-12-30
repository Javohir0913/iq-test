"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n";
import { CONSENT_EVENT } from "@/lib/consent";

const LINKS = [
  { href: "/about", key: "footer.about" },
  { href: "/contact", key: "footer.contact" },
  { href: "/privacy-policy", key: "footer.privacy" },
  { href: "/terms-of-service", key: "footer.terms" },
  { href: "/verify", key: "footer.verify" },
];

const linkClass = "focus-ring rounded underline-offset-4 transition-colors hover:text-ink hover:underline";

// Barcha sahifalar uchun umumiy footer. Test jarayonida ko‘rsatilmaydi (chalg‘itmasin).
export function SiteFooter() {
  const { t } = useI18n();
  const pathname = usePathname();
  if (pathname.startsWith("/test/")) return null;
  return (
    <footer className="border-t border-line/70">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted sm:px-6">
        <nav aria-label={t("footer.nav")}>
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {LINKS.map((l) => (
              <li key={l.href}>
                <NextLink href={l.href} className={linkClass}>
                  {t(l.key)}
                </NextLink>
              </li>
            ))}
            <li>
              <button type="button" onClick={() => window.dispatchEvent(new Event(CONSENT_EVENT))} className={linkClass}>
                {t("footer.cookies")}
              </button>
            </li>
          </ul>
        </nav>
        <p className="mt-5 max-w-3xl leading-relaxed">{t("footer.disclaimer")}</p>
        <p className="mt-4">{t("home.footer", { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  );
}
