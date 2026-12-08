// Qishki bezak-jumboq: haqiqiy mantiqiy matritsa.
// Qatorda yon shoxchalar soni 1→2→3 ga o‘sadi, ustunda qo‘l uchi o‘zgaradi: oddiy → ayri → plastinka.
// Demak "?" o‘rnida: plastinka uchli, 3 shoxchali kristall (D variant).
import { Crystal, type CrystalTip } from "./shapes";

const TIPS: CrystalTip[] = ["plain", "fork", "plate"];
const OPTIONS: { tip: CrystalTip; branches: number }[] = [
  { tip: "plate", branches: 2 },
  { tip: "fork", branches: 3 },
  { tip: "plain", branches: 3 },
  { tip: "plate", branches: 3 },
  { tip: "plate", branches: 1 },
  { tip: "fork", branches: 2 },
];

const delay = (s: number) => ({ ["--delay" as string]: `${s}s` });

export function WinterPuzzle({ label, total }: { label: string; total: number }) {
  return (
    <div className="relative">
      <div aria-hidden className="anim-glow absolute -inset-6 rounded-[32px] bg-gradient-to-br from-teal/25 via-transparent to-accent/15 blur-2xl" />
      <div
        className="frost anim-fade-up relative overflow-hidden rounded-[24px] border border-paper-line bg-paper-panel p-5 shadow-lift sm:p-7"
        style={delay(0)}
        aria-hidden
      >
        <div className="mb-4 flex items-center justify-between text-[13px] font-semibold text-paper-ink/80">
          <span>{label}</span>
          <span className="tabular">? / {total}</span>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {Array.from({ length: 8 }, (_, i) => {
            const tip = TIPS[Math.floor(i / 3)];
            const branches = (i % 3) + 1;
            return (
              <div
                key={i}
                className="anim-pop grid aspect-square place-items-center rounded-card border border-paper-line bg-paper text-[#0E2238]"
                style={delay(0.1 + i * 0.05)}
              >
                <Crystal size={58} tip={tip} branches={branches} weight={3.6} />
              </div>
            );
          })}
          <div className="anim-pop" style={delay(0.5)}>
            <div className="grid aspect-square place-items-center rounded-card border-2 border-dashed border-accent/60 bg-accent/[0.07] text-4xl font-bold text-accent-strong">
              ?
            </div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-6 gap-2">
          {OPTIONS.map((o, i) => (
            <div
              key={i}
              className={`anim-fade-up flex flex-col items-center gap-0.5 rounded-[10px] border px-0.5 pb-1 pt-1.5 ${
                i === 3 ? "border-accent bg-accent/10 text-accent-strong" : "border-paper-line bg-paper text-[#0E2238]/75"
              }`}
              style={delay(0.55 + i * 0.05)}
            >
              <Crystal size={26} tip={o.tip} branches={o.branches} weight={5} />
              <span className="text-[10px] font-bold">{"ABCDEF"[i]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Fondagi muz kristallari (qor yog‘ishi emas — sekin suzuvchi, kam sonli)
const ICE = [
  { x: "5%", y: "16%", s: 38, b: 2, tip: "fork" as CrystalTip, c: "text-teal/70", dur: 16, r1: 30 },
  { x: "88%", y: "12%", s: 26, b: 1, tip: "plate" as CrystalTip, c: "text-ink/40", dur: 19, r1: -40 },
  { x: "82%", y: "74%", s: 52, b: 3, tip: "plate" as CrystalTip, c: "text-teal/35", dur: 22, r1: 20 },
  { x: "45%", y: "90%", s: 24, b: 2, tip: "plain" as CrystalTip, c: "text-soft", dur: 15, r1: 60 },
  { x: "50%", y: "5%", s: 20, b: 1, tip: "fork" as CrystalTip, c: "text-accent/70", dur: 17, r1: -30 },
  { x: "94%", y: "45%", s: 22, b: 2, tip: "plain" as CrystalTip, c: "text-soft/90", dur: 14, r1: 45 },
  { x: "2%", y: "55%", s: 18, b: 3, tip: "plate" as CrystalTip, c: "text-ink/20", dur: 18, r1: -20 },
];

export function IceField({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {/* Katta kristall: sahifa ochilganda bir marta "o‘sadi", keyin juda sekin aylanadi */}
      <div className="absolute -right-40 -top-24 hidden text-teal/[0.13] lg:block">
        <div className="anim-spin" style={{ ["--dur" as string]: "240s" }}>
          <Crystal size={620} tip="plate" branches={3} weight={1.2} draw style={{ ["--draw-dur" as string]: "2.4s" } as React.CSSProperties} />
        </div>
      </div>
      {ICE.map((it, i) => (
        <div key={i} className="anim-pop absolute" style={{ left: it.x, top: it.y, ["--delay" as string]: `${0.2 + i * 0.08}s` }}>
          <div
            className={`anim-float ${it.c}`}
            style={{
              ["--drift" as string]: "-12px",
              ["--r1" as string]: `${it.r1}deg`,
              ["--dur" as string]: `${it.dur}s`,
              ["--delay" as string]: `${i * 0.6}s`,
            }}
          >
            <Crystal size={it.s} tip={it.tip} branches={it.b} weight={5} />
          </div>
        </div>
      ))}
    </div>
  );
}
