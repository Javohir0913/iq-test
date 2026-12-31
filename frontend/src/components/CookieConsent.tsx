"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import { CONSENT_EVENT, readConsent, saveConsent, type Consent } from "@/lib/consent";
import { buttonClass } from "./button";

// Yengil cookie banneri. Test sahifasida ko‘rsatilmaydi (javob tugmalarini to‘smasin).
export function CookieConsent() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (readConsent() === null) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(CONSENT_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_EVENT, reopen);
  }, []);

  // Google "anchor" reklamasi pastga yopishganda <body> ga padding-bottom qo‘shadi – banner uning ustida turadi
  const [lift, setLift] = useState(0);
  useEffect(() => {
    if (!open) return;
    const read = () => setLift(Math.max(0, parseFloat(getComputedStyle(document.body).paddingBottom) || 0));
    read();
    const id = setInterval(read, 1000);
    return () => clearInterval(id);
  }, [open]);

  if (!open || pathname.startsWith("/test/")) return null;

  const choose = (value: Consent) => {
    saveConsent(value);
    setOpen(false);
  };

  return (
    <div style={{ bottom: lift }} className="pointer-events-none fixed inset-x-0 z-[45] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5">
      <section
        role="dialog"
        aria-label={t("consent.title")}
        className="anim-fade-up pointer-events-auto mx-auto flex max-w-3xl flex-col gap-4 rounded-panel border border-line bg-surface p-4 shadow-lift sm:flex-row sm:items-center sm:p-5"
      >
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold tracking-tight">{t("consent.title")}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {t("consent.text")}{" "}
            <NextLink href="/privacy-policy" className="focus-ring rounded font-medium text-ink underline underline-offset-2">
              {t("consent.more")}
            </NextLink>
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button onClick={() => choose("denied")} className={buttonClass("secondary", "sm", "flex-1 sm:flex-none")}>
            {t("consent.reject")}
          </button>
          <button onClick={() => choose("granted")} className={buttonClass("dark", "sm", "flex-1 sm:flex-none")}>
            {t("consent.accept")}
          </button>
        </div>
      </section>
    </div>
  );
}
