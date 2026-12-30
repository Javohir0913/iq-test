import { ImageResponse } from "next/og";

export const alt = "Logic test";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Ijtimoiy tarmoqlar uchun umumiy rasm (brend ranglarida, matn lotin harflarida)
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#0C121D",
          color: "#E9EDF3",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ display: "flex", width: 64, height: 64, borderRadius: 18, background: "#E4572E" }} />
          <div style={{ fontSize: 34, fontWeight: 700 }}>Logic test</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Challenge your logical thinking</div>
          <div style={{ fontSize: 34, color: "#8F98A8" }}>Numbers · Patterns · Spatial reasoning</div>
        </div>
        <div style={{ fontSize: 28, color: "#F06842" }}>iq.coffee-nap.uz</div>
      </div>
    ),
    size,
  );
}
