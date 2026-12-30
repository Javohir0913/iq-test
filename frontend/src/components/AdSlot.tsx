// Kelajakdagi reklama bloklari uchun ajratilgan joy.
// ADSENSE_CLIENT va tegishli ADSENSE_SLOT_* berilmaguncha HECH NARSA chizilmaydi (bo‘sh quti ham yo‘q).
// Qoidalar: faqat kontent bo‘limlari orasida, tugmalar/navigatsiyadan uzoqda; /test sahifasida ishlatilmaydi.
import { translate, type Lang } from "@/i18n/core";
import { adsenseClient, adsenseSlot, type AdPlacement } from "@/lib/site";
import { AdPush } from "./AdPush";

export function AdSlot({ placement, lang, className = "" }: { placement: AdPlacement; lang: Lang; className?: string }) {
  const client = adsenseClient();
  const slot = adsenseSlot(placement);
  if (!client || !slot) return null;
  return (
    <aside aria-label={translate(lang, "ads.label")} className={`mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 ${className}`}>
      <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-widest text-muted">{translate(lang, "ads.label")}</p>
      <div className="min-h-[120px] overflow-hidden rounded-card border border-line/70 bg-surface-2/50">
        <ins
          className="adsbygoogle"
          style={{ display: "block" }}
          data-ad-client={client}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
      <AdPush />
    </aside>
  );
}
