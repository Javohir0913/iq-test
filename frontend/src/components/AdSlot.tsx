// Qo‘lda joylanadigan reklama bloklari uchun ajratilgan joy (server komponenti).
// ADSENSE_CLIENT va tegishli ADSENSE_SLOT_* berilmaguncha HECH NARSA chizilmaydi (bo‘sh quti ham yo‘q).
// Xavfsizlik qoidalari:
//  - faqat kontent bo‘limlari orasida; tugma/navigatsiyadan kamida 56px (py-14) uzoqda;
//  - har doim "Reklama" yorlig‘i va chegara bilan;
//  - /test sahifasida ISHLATILMAYDI (tasodifiy bosishlar xavfi);
//  - joy oldindan band qilinadi (min-height) – sahifa sakramaydi (CLS);
//  - Google reklama topmasa (data-ad-status="unfilled") blok CSS orqali yig‘iladi (globals.css, .ad-slot).
import { translate, type Lang } from "@/i18n/core";
import { adsenseClient, adsenseSlot, type AdPlacement } from "@/lib/site";
import { AdPush } from "./AdPush";

type AdFormat = "auto" | "horizontal";

const RESERVED: Record<AdFormat, string> = {
  // moslashuvchan displey: telefonda odatda 300×250 / 336×280
  auto: "min-h-[280px]",
  // gorizontal banner: telefonda 320×100, kompyuterda 728×90
  horizontal: "min-h-[100px] md:min-h-[90px]",
};

export function AdSlot({
  placement,
  lang,
  format = "auto",
  className = "",
}: {
  placement: AdPlacement;
  lang: Lang;
  format?: AdFormat;
  className?: string;
}) {
  const client = adsenseClient();
  const slot = adsenseSlot(placement);
  if (!client || !slot) return null;
  const label = translate(lang, "ads.label");
  return (
    <aside aria-label={label} data-ad-area={placement} className={`ad-slot mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 ${className}`}>
      <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-widest text-muted">{label}</p>
      <div className={`rounded-card border border-line/70 bg-surface-2/50 ${RESERVED[format]}`}>
        <ins
          className="adsbygoogle"
          style={{ display: "block" }}
          data-ad-client={client}
          data-ad-slot={slot}
          data-ad-format={format}
          data-full-width-responsive="false"
        />
      </div>
      <AdPush client={client} />
    </aside>
  );
}
