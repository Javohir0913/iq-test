// Tilni aniqlash: ?lang= → cookie → Accept-Language → ingliz (qidiruv/AdSense botlari uchun).
// Natija server komponentlarga "x-lang" sarlavhasi orqali uzatiladi.
import { NextResponse, type NextRequest } from "next/server";

const LANGS = ["uz", "ru", "en"] as const;
type Lang = (typeof LANGS)[number];
const isLang = (v: string | null | undefined): v is Lang => !!v && (LANGS as readonly string[]).includes(v);

function negotiate(header: string | null): Lang {
  if (!header) return "en";
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { code: tag.trim().slice(0, 2).toLowerCase(), q: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { code } of ranked) if (isLang(code)) return code;
  return "en";
}

export function middleware(req: NextRequest) {
  const param = req.nextUrl.searchParams.get("lang");
  const cookie = req.cookies.get("lang")?.value;
  const lang: Lang = isLang(param) ? param : isLang(cookie) ? cookie : negotiate(req.headers.get("accept-language"));

  const headers = new Headers(req.headers);
  headers.set("x-lang", lang);
  // Layout /test sahifasida reklama skriptini yuklamasligi uchun
  headers.set("x-pathname", req.nextUrl.pathname);
  const res = NextResponse.next({ request: { headers } });
  // Havoladagi ?lang= tanlovi keyingi sahifalarda ham saqlansin
  if (isLang(param) && param !== cookie) {
    res.cookies.set("lang", param, { path: "/", maxAge: 31536000, sameSite: "lax" });
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/|api/|admin|static/|media/|fonts/|healthz|.*\\.[a-z0-9]+$).*)"],
};
