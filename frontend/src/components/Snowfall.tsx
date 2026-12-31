"use client";

// Realistik qor yog‘ishi (faqat qish mavsumida layout qo‘shadi).
// * Chuqurlik: uzoqdagi parchalar mayda, xira va sekin; yaqindagilar yirik, yumshoq va tez.
// * Shamol: sekin o‘zgaradigan oqim + vaqti-vaqti bilan esadigan shamol.
// * Sichqoncha/barmoq bosilganda — o‘sha nuqtadan qor sachraydi, atrofdagi parchalar sochiladi.
// * Kursor yaqinlashsa parchalar chetga suriladi.
// * window "snowburst" hodisasi — katta portlash (jumboq to‘g‘ri yechilganda).
// * /test/... sahifada, prefers-reduced-motion da va yashirin vkladkada ishlamaydi.
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  z: number; // 0 (uzoq) .. 1 (yaqin)
  r: number;
  vx: number;
  vy: number;
  fall: number; // o‘ziga xos tushish tezligi
  sway: number;
  swayF: number;
  phase: number;
  alpha: number;
  life: number; // sachragan parchalar uchun (Infinity = oddiy qor)
  max: number;
  kind: number; // 0 = yumshoq dona, 1..3 = kristall
  rot: number;
  spin: number;
}

export function burstSnow(x: number, y: number, power = 1) {
  window.dispatchEvent(new CustomEvent("snowburst", { detail: { x, y, power } }));
}

// Qor parchalari tasvirlari (bir marta chiziladi, keyin nusxalanadi — tez).
// [0] — uzoqdagi mayda yumshoq dona; [1..3] — olti qirrali haqiqiy qor kristallari.
function sprites(dark: boolean) {
  const S = 96;
  const ink = dark ? "rgba(255,255,255,1)" : "rgba(255,255,255,1)";
  const edge = dark ? "rgba(170,215,255,0.55)" : "rgba(95,135,175,0.75)";
  const glow = dark ? "rgba(190,225,255,0.9)" : "rgba(80,120,165,0.45)";
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    return [c, c.getContext("2d")!] as const;
  };
  // yumshoq dona
  const [d, dg] = mk();
  const grad = dg.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  if (dark) {
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.4, "rgba(240,248,255,0.8)");
    grad.addColorStop(1, "rgba(200,225,255,0)");
  } else {
    grad.addColorStop(0, "rgba(140,170,200,0.95)");
    grad.addColorStop(0.45, "rgba(160,190,218,0.6)");
    grad.addColorStop(1, "rgba(180,204,228,0)");
  }
  dg.fillStyle = grad;
  dg.fillRect(0, 0, S, S);
  const out: HTMLCanvasElement[] = [d];
  // kristallar: v = 0 (shoxli), 1 (ayri uchli), 2 (plastinkali)
  for (let v = 0; v < 3; v++) {
    const [c, g] = mk();
    g.translate(S / 2, S / 2);
    const R = S * 0.42;
    const arm = () => {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -R);
      const br = v === 2 ? [0.45] : [0.38, 0.62];
      for (const t of br) {
        const L = R * (v === 0 ? 0.34 : 0.26) * (1 - t * 0.3);
        g.moveTo(0, -R * t);
        g.lineTo(-L * 0.87, -R * t - L * 0.5);
        g.moveTo(0, -R * t);
        g.lineTo(L * 0.87, -R * t - L * 0.5);
      }
      if (v === 1) {
        g.moveTo(0, -R * 0.86);
        g.lineTo(-R * 0.12, -R * 1.0);
        g.moveTo(0, -R * 0.86);
        g.lineTo(R * 0.12, -R * 1.0);
      }
      g.stroke();
      if (v === 2) {
        g.beginPath();
        for (let k = 0; k < 6; k++) {
          const an = (Math.PI / 3) * k;
          const px = Math.cos(an) * R * 0.13;
          const py = -R * 0.86 + Math.sin(an) * R * 0.13;
          if (k) g.lineTo(px, py);
          else g.moveTo(px, py);
        }
        g.closePath();
        g.fill();
      }
    };
    const draw = (color: string, width: number) => {
      g.strokeStyle = color;
      g.fillStyle = color;
      g.lineWidth = width;
      g.lineCap = "round";
      g.lineJoin = "round";
      for (let k = 0; k < 6; k++) {
        g.save();
        g.rotate((Math.PI / 3) * k);
        arm();
        g.restore();
      }
      g.beginPath();
      g.arc(0, 0, S * 0.06, 0, Math.PI * 2);
      g.fill();
    };
    g.shadowColor = glow;
    g.shadowBlur = S * 0.06;
    draw(edge, S * 0.075); // kontur (och fonda ko‘rinishi uchun)
    g.shadowBlur = 0;
    draw(ink, S * 0.04);
    out.push(c);
  }
  return out;
}

export function Snowfall() {
  const ref = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const off = pathname.startsWith("/test/");

  useEffect(() => {
    if (off) return;
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const flakes: Flake[] = [];
    const pointer = { x: -9999, y: -9999 };
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let gust = 0;
    let gustTarget = 0;
    let nextGust = 4 + Math.random() * 6;
    let adScan = 0;
    let adEls: HTMLElement[] = [];

    const isDark = () => document.documentElement.classList.contains("dark");
    let imgs = sprites(isDark());
    const mo = new MutationObserver(() => (imgs = sprites(isDark())));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const make = (top = false): Flake => {
      const z = Math.pow(Math.random(), 1.6); // ko‘pchiligi uzoqda
      const r = 1 + z * 4.2 + Math.random() * 0.8;
      return {
        x: Math.random() * (w + 100) - 50,
        y: top ? -20 - Math.random() * 60 : Math.random() * h,
        z,
        r,
        vx: 0,
        vy: 0,
        fall: 18 + z * 62 + Math.random() * 14,
        sway: 6 + z * 22 + Math.random() * 10,
        swayF: 0.4 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + z * 0.6,
        life: Infinity,
        max: Infinity,
        kind: z > 0.3 ? 1 + Math.floor(Math.random() * 3) : 0,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 1.4,
      };
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(160, Math.max(45, (w * h) / 9000)));
      let base = flakes.filter((f) => f.life === Infinity).length;
      while (base < target) {
        flakes.push(make());
        base++;
      }
    };

    const splash = (x: number, y: number, power = 1) => {
      const n = Math.round(56 * power);
      for (let k = 0; k < n; k++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5; // asosan yuqoriga va yon tomonga
        const s = (120 + Math.random() * 320) * (0.7 + power * 0.3);
        const z = 0.4 + Math.random() * 0.6;
        const life = 1.1 + Math.random() * 1.2;
        flakes.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          z,
          r: 1.6 + Math.random() * 3.2 * z,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          fall: 0,
          sway: 4,
          swayF: 1,
          phase: Math.random() * 6,
          alpha: 0.9,
          life,
          max: life,
          kind: Math.random() < 0.75 ? 1 + Math.floor(Math.random() * 3) : 0,
          rot: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 6,
        });
      }
      // atrofdagi tushayotgan parchalarni sochib yuborish
      const R = 150 * (0.8 + power * 0.4);
      for (const f of flakes) {
        if (f.life !== Infinity) continue;
        const dx = f.x - x;
        const dy = f.y - y;
        const d = Math.hypot(dx, dy);
        if (d < R && d > 0.5) {
          const k = (1 - d / R) * 420 * (0.5 + f.z);
          f.vx += (dx / d) * k;
          f.vy += (dy / d) * k * 0.8;
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      // shamol: sekin oqim + vaqti-vaqti bilan esish
      nextGust -= dt;
      if (nextGust <= 0) {
        gustTarget = (Math.random() - 0.35) * 70;
        nextGust = 5 + Math.random() * 8;
        setTimeout(() => (gustTarget = 0), 1800 + Math.random() * 1500);
      }
      gust += (gustTarget - gust) * Math.min(1, dt * 0.8);
      const wind = Math.sin(t * 0.13) * 10 + Math.sin(t * 0.047 + 1) * 8 + gust;

      ctx.clearRect(0, 0, w, h);
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        const burst = f.life !== Infinity;

        if (!burst) {
          const dx = f.x - pointer.x;
          const dy = f.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 90 * 90 && d2 > 1) {
            const d = Math.sqrt(d2);
            const force = (1 - d / 90) * 220 * (0.4 + f.z);
            f.vx += (dx / d) * force * dt;
            f.vy += (dy / d) * force * dt * 0.5;
          }
          f.vx *= 1 - Math.min(1, dt * 2.2);
          f.vy *= 1 - Math.min(1, dt * 2.2);
          f.phase += dt * f.swayF;
          f.x += (Math.sin(f.phase) * f.sway + wind * (0.35 + f.z * 0.9) + f.vx) * dt;
          f.y += (f.fall + f.vy) * dt;
        } else {
          // sachragan qor: havo qarshiligi + og‘irlik, keyin sekin erib yo‘qoladi
          f.vx *= 1 - Math.min(1, dt * 2.6);
          f.vy = f.vy * (1 - Math.min(1, dt * 2.6)) + 240 * dt;
          f.x += (f.vx + wind * 0.4) * dt;
          f.y += f.vy * dt;
          f.life -= dt;
          if (f.life <= 0) {
            flakes.splice(i, 1);
            continue;
          }
        }

        if (f.y > h + 20 || f.x < -60 || f.x > w + 60) {
          if (burst) {
            flakes.splice(i, 1);
            continue;
          }
          Object.assign(f, make(true));
          if (f.x < -60 || f.x > w + 60) f.x = Math.random() * w;
        }

        const a = burst ? f.alpha * Math.min(1, f.life / (f.max * 0.5)) : f.alpha;
        ctx.globalAlpha = a;
        if (f.kind === 0) {
          const s = f.r * 2.6;
          ctx.drawImage(imgs[0], f.x - s / 2, f.y - s / 2, s, s);
        } else {
          f.rot += f.spin * dt;
          const s = f.r * 4.4;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(imgs[f.kind], -s / 2, -s / 2, s, s);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      // Reklama ustiga qor chizilmaydi (AdSense: reklamani boshqa element to‘smasligi kerak)
      if (now - adScan > 1000) {
        adScan = now;
        adEls = Array.from(document.querySelectorAll<HTMLElement>("ins.adsbygoogle, [data-ad-area]"));
      }
      for (const el of adEls) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < h) ctx.clearRect(r.left, r.top, r.width, r.height);
      }
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onDown = (e: PointerEvent) => {
      onMove(e);
      splash(e.clientX, e.clientY, e.pointerType === "touch" ? 0.8 : 1);
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
    };
    const onBurst = (e: Event) => {
      const { x, y, power } = (e as CustomEvent<{ x: number; y: number; power?: number }>).detail;
      splash(x, y, (power ?? 1) * 1.6);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("snowburst", onBurst);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("snowburst", onBurst);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [off]);

  if (off) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-30" />;
}
