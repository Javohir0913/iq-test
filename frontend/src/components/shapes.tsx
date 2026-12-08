// Test uslubidagi geometrik shakllar (yulduz, uchburchak, panjara, strelka)

type ShapeProps = React.SVGProps<SVGSVGElement> & { size?: number };

function starPath(points: number, outer: number, inner: number, cx = 50, cy = 50) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / points) * i - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

export function Star({ points = 5, inner = 0.45, size = 48, ...rest }: Omit<ShapeProps, "points"> & { points?: number; inner?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden {...rest}>
      <path d={starPath(points, 46, 46 * inner)} fill="currentColor" />
    </svg>
  );
}

export function Triangle({ size = 48, ...rest }: ShapeProps) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden {...rest}>
      <path d="M50 8 94 88H6Z" fill="currentColor" />
    </svg>
  );
}

export function Ring({ size = 48, ...rest }: ShapeProps) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden {...rest}>
      <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="9" />
    </svg>
  );
}

export function Grid3({ size = 48, filled = [0, 4], accent, ...rest }: ShapeProps & { filled?: number[]; accent?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden {...rest}>
      {Array.from({ length: 9 }, (_, i) => {
        const x = 6 + (i % 3) * 30;
        const y = 6 + Math.floor(i / 3) * 30;
        const isAccent = accent === i;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="28"
            height="28"
            rx="5"
            fill={isAccent ? "rgb(var(--accent))" : filled.includes(i) ? "currentColor" : "none"}
            stroke={isAccent ? "none" : "currentColor"}
            strokeWidth="3"
          />
        );
      })}
    </svg>
  );
}

export function CurvedArrow({ size = 48, ...rest }: ShapeProps) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden {...rest}>
      <path
        d="M78 52a28 28 0 1 1-9-21"
        fill="none"
        stroke="currentColor"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path d="M58 16l20 4-6 19z" fill="currentColor" />
    </svg>
  );
}

export function Diamond({ size = 48, ...rest }: ShapeProps) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden {...rest}>
      <path d="M50 6 94 50 50 94 6 50Z" fill="currentColor" />
    </svg>
  );
}

// ---------- Qish: qoida bo‘yicha o‘sadigan muz kristali ----------
// 6 ta qo‘l (60° simmetriya). `branches` — har qo‘ldagi yon shoxchalar soni (0–3),
// `tip` — qo‘l uchi: oddiy, ayri (fork) yoki olti burchakli plastinka (plate).
export type CrystalTip = "plain" | "fork" | "plate";

function crystalPaths(branches: number, tip: CrystalTip) {
  const arm: string[] = [];
  const R = 37;
  arm.push(`M50 50L50 ${50 - R}`);
  const spots = [0.4, 0.58, 0.74].slice(0, branches);
  spots.forEach((t, i) => {
    const y = 50 - R * t;
    const len = 13 - i * 3;
    const dx = len * Math.sin(Math.PI / 3);
    const dy = len * Math.cos(Math.PI / 3);
    arm.push(`M50 ${y.toFixed(1)}L${(50 - dx).toFixed(1)} ${(y - dy).toFixed(1)}M50 ${y.toFixed(1)}L${(50 + dx).toFixed(1)} ${(y - dy).toFixed(1)}`);
  });
  if (tip === "fork") arm.push(`M50 ${50 - R}L42.5 ${50 - R - 8}M50 ${50 - R}L57.5 ${50 - R - 8}`);
  if (tip === "plate") {
    const cy = 50 - R - 5;
    const h: string[] = [];
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 3) * k;
      h.push(`${(50 + 6.2 * Math.cos(a)).toFixed(1)} ${(cy + 6.2 * Math.sin(a)).toFixed(1)}`);
    }
    arm.push(`M${h.join("L")}Z`);
  }
  return arm.join("");
}

export function Crystal({
  size = 48,
  branches = 2,
  tip = "plain",
  weight = 4,
  draw = false,
  ...rest
}: ShapeProps & { branches?: number; tip?: CrystalTip; weight?: number; draw?: boolean }) {
  const d = crystalPaths(branches, tip);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden fill="none" {...rest}>
      <g stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round">
        {Array.from({ length: 6 }, (_, k) => (
          <path
            key={k}
            d={d}
            transform={`rotate(${k * 60} 50 50)`}
            pathLength={draw ? 1 : undefined}
            className={draw ? "anim-draw" : undefined}
            style={draw ? ({ ["--draw-delay" as string]: `${0.15 * k}s` } as React.CSSProperties) : undefined}
          />
        ))}
        <path d="M50 44.5 54.8 47.3V52.7L50 55.5 45.2 52.7V47.3Z" />
      </g>
    </svg>
  );
}

// Bezak yulduz: qish mavsumida o‘rniga muz kristali chiqadi (CSS bilan, hydration'siz)
export function DecorStar({
  points = 4,
  inner = 0.4,
  size = 48,
  className = "",
}: { points?: number; inner?: number; size?: number; className?: string }) {
  return (
    <>
      <Star points={points} inner={inner} size={size} className={`no-winter ${className}`} />
      <Crystal size={size} tip="plate" branches={2} weight={size > 60 ? 3 : 5} className={`only-winter ${className}`} />
    </>
  );
}
