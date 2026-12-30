import type { Metadata } from "next";
import { DocPage } from "@/components/DocPage";
import { Send } from "@/components/icons";
import { translate } from "@/i18n/core";
import { serverLang } from "@/lib/serverApi";
import { getServerMeta } from "@/lib/serverMeta";
import { contactEmail, pageMetadata } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await serverLang();
  return pageMetadata(lang, "/contact", translate(lang, "contact.title"), translate(lang, "contact.description"));
}

export default async function ContactPage() {
  const lang = await serverLang();
  const t = (k: string) => translate(lang, k);
  const email = contactEmail();
  const bot = (await getServerMeta()).telegram_bot;
  const card = "focus-ring flex items-center gap-4 rounded-panel border border-line bg-surface p-5 shadow-soft transition-shadow hover:shadow-lift";
  return (
    <DocPage lang={lang} ns="contact">
      <address className="mt-8 grid gap-4 not-italic sm:grid-cols-2">
        {email && (
          <a href={`mailto:${email}`} className={card}>
            <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-card bg-ink text-lg font-bold text-page">@</span>
            <span className="min-w-0">
              <span className="block text-sm text-muted">{t("contact.email_label")}</span>
              <span className="block break-words font-semibold">{email}</span>
            </span>
          </a>
        )}
        {bot && (
          <a href={`https://t.me/${bot}`} target="_blank" rel="noopener noreferrer" className={card}>
            <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-card bg-teal text-white">
              <Send size={20} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm text-muted">{t("contact.telegram_label")}</span>
              <span className="block break-words font-semibold">@{bot}</span>
            </span>
          </a>
        )}
      </address>
    </DocPage>
  );
}
