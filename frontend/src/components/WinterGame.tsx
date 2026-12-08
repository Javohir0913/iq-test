"use client";

// O‘ynaladigan qishki jumboq (bosh sahifa, faqat qish).
// Har bir jumboq qoida bo‘yicha yaratiladi: qatorda bitta belgi o‘zgaradi, ustunda boshqasi.
// To‘g‘ri javob — kristall "o‘sadi" va qor portlaydi; ketma-ketlik va rekord saqlanadi.
import { useCallback, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { useI18n } from "@/i18n";
import { useTelegram } from "@/lib/telegram";
import { Crystal, type CrystalTip } from "./shapes";
import { burstSnow } from "./Snowfall";

type Attr = "tip" | "branches";
interface Cell {
  tip: CrystalTip;
  branches: number;
}
interface Puzzle {
  cells: Cell[]; // 9 ta, oxirgisi — javob
  options: Cell[]; // 6 ta
  answer: number;
  rowAttr: Attr; // qator bo‘ylab (chapdan o‘ngga) o‘zgaradi
  colAttr: Attr;
}

const TIPS: CrystalTip[] = ["plain", "fork", "plate"];
const BRANCHES = [1, 2, 3];
const BEST_KEY = "iq.winter.best";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle<T>(arr: T[], r: () => number) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const same = (a: Cell, b: Cell) => a.tip === b.tip && a.branches === b.branches;

function makePuzzle(seed: number): Puzzle {
  const r = rng(seed);
  const rowAttr: Attr = r() < 0.5 ? "branches" : "tip";
  const colAttr: Attr = rowAttr === "tip" ? "branches" : "tip";
  const tips = shuffle(TIPS, r);
  const br = shuffle(BRANCHES, r);
  const cells: Cell[] = [];
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++) {
      const across = col; // qator ichida o‘zgaradigan indeks
      const down = row;
      cells.push({
        tip: tips[rowAttr === "tip" ? across : down],
        branches: br[rowAttr === "branches" ? across : down],
      });
    }
  const correct = cells[8];
  const pool: Cell[] = [];
  for (const tip of TIPS) for (const b of BRANCHES) if (!(tip === correct.tip && b === correct.branches)) pool.push({ tip, branches: b });
  // Chalg‘ituvchilar: avval javobga bitta belgi bilan o‘xshashlari (qiyinroq)
  const near = shuffle(pool.filter((c) => c.tip === correct.tip || c.branches === correct.branches), r);
  const far = shuffle(pool.filter((c) => c.tip !== correct.tip && c.branches !== correct.branches), r);
  const options = shuffle([correct, ...near.slice(0, 3), ...far.slice(0, 2)], r);
  return { cells, options, answer: options.findIndex((o) => same(o, correct)), rowAttr, colAttr };
}

type State = "idle" | "wrong" | "solved";

export function WinterGame({ total }: { total: number }) {
  const { t } = useI18n();
  const { haptic } = useTelegram();
  const [seed, setSeed] = useState(7); // SSR va birinchi chizish bir xil bo‘lishi uchun doimiy
  const [p, setP] = useState(() => makePuzzle(7));
  const [state, setState] = useState<State>("idle");
  const [wrong, setWrong] = useState<number[]>([]);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const qRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(BEST_KEY)) || 0);
    } catch {
      /* e’tiborsiz */
    }
  }, []);

  const pick = useCallback(
    (i: number) => {
      if (state === "solved" || wrong.includes(i)) return;
      if (i === p.answer) {
        setState("solved");
        haptic("success");
        const ns = wrong.length === 0 ? streak + 1 : 1;
        setStreak(ns);
        if (ns > best) {
          setBest(ns);
          try {
            localStorage.setItem(BEST_KEY, String(ns));
          } catch {
            /* e’tiborsiz */
          }
        }
        const box = qRef.current?.getBoundingClientRect();
        if (box) burstSnow(box.left + box.width / 2, box.top + box.height / 2);
      } else {
        setState("wrong");
        setWrong((w) => [...w, i]);
        setStreak(0);
        haptic("select");
      }
    },
    [state, wrong, p.answer, streak, best, haptic],
  );

  const next = () => {
    const s = seed + 1 + Math.floor(Math.random() * 1000);
    setSeed(s);
    setP(makePuzzle(s));
    setState("idle");
    setWrong([]);
  };

  const attrName = (a: Attr) => t(a === "tip" ? "home.wp.attr_tip" : "home.wp.attr_branches");
  const solved = state === "solved";

  return (
    <div className="relative">
      <div aria-hidden className="anim-glow absolute -inset-6 rounded-[32px] bg-gradient-to-br from-teal/25 via-transparent to-accent/15 blur-2xl" />
      <section
        aria-label={t("home.winter_puzzle")}
        className="frost anim-fade-up relative overflow-hidden rounded-[24px] border border-paper-line bg-paper-panel p-5 shadow-lift sm:p-7"
      >
        <div className="mb-4 flex items-center justify-between gap-3 text-[13px] font-semibold text-paper-ink/80">
          <h2>{t("home.winter_puzzle")}</h2>
          <span className="tabular shrink-0" title={t("home.wp.best", { n: best })}>
            {streak > 0 ? `❄ ${streak}` : `? / ${total}`}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4" aria-hidden>
          {p.cells.slice(0, 8).map((c, i) => (
            <div
              key={`${seed}-${i}`}
              className="anim-pop grid aspect-square place-items-center rounded-card border border-paper-line bg-paper text-[#0E2238]"
              style={{ ["--delay" as string]: `${0.05 + i * 0.04}s` }}
            >
              <Crystal size={58} tip={c.tip} branches={c.branches} weight={3.6} />
            </div>
          ))}
          <div ref={qRef}>
            {solved ? (
              <div className="grid aspect-square place-items-center rounded-card border-2 border-accent bg-paper text-accent-strong">
                <Crystal
                  size={58}
                  tip={p.cells[8].tip}
                  branches={p.cells[8].branches}
                  weight={3.6}
                  draw
                  style={{ ["--draw-dur" as string]: "0.7s" } as React.CSSProperties}
                />
              </div>
            ) : (
              <div className="grid aspect-square place-items-center rounded-card border-2 border-dashed border-accent/60 bg-accent/[0.07] text-4xl font-bold text-accent-strong">
                ?
              </div>
            )}
          </div>
        </div>

        <div role="group" aria-label={t("home.wp.pick")} className="mt-5 grid grid-cols-6 gap-2">
          {p.options.map((o, i) => {
            const isWrong = wrong.includes(i);
            const isRight = solved && i === p.answer;
            return (
              <button
                key={`${seed}-${i}`}
                type="button"
                onClick={() => pick(i)}
                disabled={isWrong || (solved && !isRight)}
                aria-label={`${"ABCDEF"[i]}`}
                className={`focus-ring flex flex-col items-center gap-0.5 rounded-[10px] border px-0.5 pb-1 pt-1.5 transition-[transform,background,border-color,opacity] duration-200 ${
                  isRight
                    ? "border-accent bg-accent/10 text-accent-strong"
                    : isWrong
                      ? "wp-shake border-paper-line bg-paper text-[#0E2238]/30"
                      : "border-paper-line bg-paper text-[#0E2238]/80 hover:-translate-y-0.5 hover:border-accent/60 active:scale-95"
                } ${solved && !isRight ? "opacity-40" : ""}`}
              >
                <Crystal size={26} tip={o.tip} branches={o.branches} weight={5} />
                <span className="text-[10px] font-bold">{"ABCDEF"[i]}</span>
              </button>
            );
          })}
        </div>

        <div aria-live="polite" className="mt-4 min-h-[44px] text-[13px] leading-snug text-paper-ink/80">
          {state === "idle" && <p>{t("home.wp.pick")}</p>}
          {state === "wrong" && (
            <p>
              {t("home.wp.wrong")}{" "}
              {wrong.length >= 1 && t("home.wp.hint", { a: attrName(p.rowAttr), b: attrName(p.colAttr) })}
            </p>
          )}
          {solved && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-paper-ink">
                {t("home.wp.correct", { n: streak })}
                {best > 1 && <span className="ml-1 font-normal text-paper-ink/60">{t("home.wp.best", { n: best })}</span>}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={next}
                  className="focus-ring h-9 rounded-btn border border-paper-line bg-paper px-3 text-[13px] font-semibold text-paper-ink hover:border-accent/60"
                >
                  {t("home.wp.next")}
                </button>
                <NextLink
                  href="/start"
                  className="focus-ring inline-flex h-9 items-center rounded-btn bg-accent-strong px-3 text-[13px] font-semibold text-white"
                >
                  {t("home.wp.real")}
                </NextLink>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
