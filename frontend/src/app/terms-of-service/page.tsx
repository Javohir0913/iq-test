import type { Metadata } from "next";
import { DocPage } from "@/components/DocPage";
import { translate } from "@/i18n/core";
import { serverLang } from "@/lib/serverApi";
import { pageMetadata } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await serverLang();
  return pageMetadata(lang, "/terms-of-service", translate(lang, "terms.title"), translate(lang, "terms.description"));
}

export default async function TermsPage() {
  return <DocPage lang={await serverLang()} ns="terms" />;
}
