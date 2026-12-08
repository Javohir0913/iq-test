"use client";

// Qor yog‘ishi (faqat qish mavsumida layout qo‘shadi).
// * Kursor/barmoq yaqinlashsa qor parchalari chetga uchadi.
// * window "snowburst" hodisasi — berilgan nuqtadan qor portlashi (jumboq to‘g‘ri yechilganda).
// * Test yechilayotgan sahifada (/test/...) diqqatni bo‘lmaslik uchun o‘chadi.
// * prefers-reduced-motion va yashirin vkladkada ishlamaydi; telefonda kamroq parcha.
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

interface Flake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  spin: number;
  rot: number;
  crystal: boolean;
  life: number; // portlash parchalari uchun (Infinity = oddiy qor)
}

export function burstSnow(x: number, y: number) {
  window.dispatchEvent(new CustomEvent("snowburst", { detail: { x, y } }));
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

    const make = (top = false): Flake => {
      const r = 0.8 + Math.random() * 2.6;
      return {
        x: Math.random() * w,
        y: top ? -10 - Math.random() * 40 : Math.random() * h,
        r,
        vx: 0,
        vy: 14 + r * 9 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.8,
        rot: Math.random() * Math.PI,
        crystal: r > 2.7 && Math.random() < 0.55,
        life: Infinity,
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
      const target = Math.round(Math.min(90, Math.max(28, (w * h) / 16000)));
      const base = flakes.filter((f) => f.life === Infinity);
      while (base.length < target) {
        const f = make();
        flakes.push(f);
        base.push(f);
      }
    };

    const color = () =>
      document.documentElement.classList.contains("dark") ? "rgba(225,240,255,0.85)" : "rgba(120,160,195,0.55)";
    let fill = color();
    const mo = new MutationObserver(() => (fill = color()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const drawCrystal = (f: Flake) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.strokeStyle = fill;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      const L = f.r * 2.1;
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI / 3) * k;
        ctx.moveTo(-Math.cos(a) * L, -Math.sin(a) * L);
        ctx.lineTo(Math.cos(a) * L, Math.sin(a) * L);
      }
      ctx.stroke();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = fill;
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        // kursordan qochish
        const dx = f.x - pointer.x;
        const dy = f.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 110 * 110 && d2 > 1) {
          const d = Math.sqrt(d2);
          const force = (1 - d / 110) * 260;
          f.vx += (dx / d) * force * dt;
        }
        f.vx *= 0.96;
        f.phase += dt * 1.3;
        f.rot += f.spin * dt;
        f.x += (Math.sin(f.phase) * 12 + f.vx) * dt;
        f.y += f.vy * dt;
        if (f.life !== Infinity) {
          f.vy += 60 * dt; // portlash parchalari pastga qaytadi
          f.life -= dt;
          if (f.life <= 0) {
            flakes.splice(i, 1);
            continue;
          }
        }
        if (f.y > h + 10 || f.x < -20 || f.x > w + 20) {
          if (f.life !== Infinity) {
            flakes.splice(i, 1);
            continue;
          }
          Object.assign(f, make(true));
        }
        if (f.crystal) drawCrystal(f);
        else {
          ctx.globalAlpha = f.life === Infinity ? 1 : Math.min(1, f.life);
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onLeave = () => {
      pointer.x = pointer.y = -9999;
    };
    const onBurst = (e: Event) => {
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      for (let k = 0; k < 46; k++) {
        const a = Math.random() * Math.PI * 2;
        const s = 80 + Math.random() * 220;
        flakes.push({
          x,
          y,
          r: 1 + Math.random() * 2.4,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 60,
          phase: 0,
          spin: (Math.random() - 0.5) * 4,
          rot: 0,
          crystal: Math.random() < 0.4,
          life: 1.2 + Math.random() * 0.8,
        });
      }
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
    window.addEventListener("pointerdown", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("snowburst", onBurst);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("snowburst", onBurst);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [off]);

  if (off) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-30" />;
}
