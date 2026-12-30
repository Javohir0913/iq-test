import type { Metadata } from "next";
import { DocPage } from "@/components/DocPage";
import { translate } from "@/i18n/core";
import { serverLang } from "@/lib/serverApi";
import { pageMetadata } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await serverLang();
  return pageMetadata(lang, "/privacy-policy", translate(lang, "privacy.title"), translate(lang, "privacy.description"));
}

export default async function PrivacyPolicyPage() {
  return <DocPage lang={await serverLang()} ns="privacy" />;
}
