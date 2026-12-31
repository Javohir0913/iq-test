import type { Metadata } from "next";
import { AdSlot } from "@/components/AdSlot";
import { ResultAdsProvider } from "@/components/ResultAds";
import { serverLang } from "@/lib/serverApi";

// Shaxsiy sahifa – qidiruv tizimlariga chiqmaydi
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Reklama bloklari serverda tayyorlanadi; sahifa ularni faqat natija muvaffaqiyatli yuklanganda,
// tugmalardan uzoqda joylashtiradi (yuklanish / xato holatida reklama ko‘rsatilmaydi).
export default async function ResultLayout({ children }: { children: React.ReactNode }) {
  const lang = await serverLang();
  return (
    <ResultAdsProvider
      top={<AdSlot placement="result_top" lang={lang} className="!px-0" />}
      bottom={<AdSlot placement="result_bottom" lang={lang} className="!px-0 !pb-0" />}
    >
      {children}
    </ResultAdsProvider>
  );
}
