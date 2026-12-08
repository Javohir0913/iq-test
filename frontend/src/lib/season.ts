// Mavsumiy dizayn. Qish (dekabr–fevral) avtomatik yoqiladi, martda o‘zi o‘chadi.
// Majburlash: SEASON=winter (har doim qish) yoki SEASON=off (hech qachon) — konteyner muhit o‘zgaruvchisi.
export type Season = "winter" | null;

export function currentSeason(now: Date = new Date()): Season {
  const forced = process.env.SEASON?.trim().toLowerCase();
  if (forced === "off" || forced === "none") return null;
  if (forced === "winter") return "winter";
  const m = now.getMonth(); // 0 = yanvar
  return m === 11 || m <= 1 ? "winter" : null;
}
