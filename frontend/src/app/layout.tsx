import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { I18nProvider } from "@/i18n";
import { translate } from "@/i18n/core";
import { ThemeProvider } from "@/lib/theme";
import { themeInitScript } from "@/lib/themeScript";
import { AuthProvider } from "@/lib/auth";
import { TelegramProvider } from "@/lib/telegram";
import { currentSeason } from "@/lib/season";
import { Snowfall } from "@/components/Snowfall";
import { SiteFooter } from "@/components/SiteFooter";
import { CookieConsent } from "@/components/CookieConsent";
import { serverLang as getLang } from "@/lib/serverApi";
import { consentInitScript } from "@/lib/consent";
import { SITE_URL, adsenseClient, pageMetadata } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    metadataBase: new URL(SITE_URL),
    ...pageMetadata(lang, "/", translate(lang, "meta.title"), translate(lang, "meta.description")),
    applicationName: translate(lang, "common.brand"),
    icons: { icon: "/icon.svg" },
  };
}

export function generateViewport(): Viewport {
  const winter = currentSeason() === "winter";
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: winter ? "#F2F6FA" : "#FBFAF7" },
      { media: "(prefers-color-scheme: dark)", color: winter ? "#06111F" : "#0C121D" },
    ],
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const adsClient = adsenseClient();
  // Test jarayoni to‘liq reklamasiz: /test sahifasida AdSense skripti (Auto ads ham) yuklanmaydi
  const adFreePage = ((await headers()).get("x-pathname") ?? "").startsWith("/test/");
  return (
    <html lang={lang} data-season={currentSeason() ?? undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* Cookie roziligi (Consent Mode v2): reklama skriptidan oldin, standart holat – rad etilgan */}
        <script dangerouslySetInnerHTML={{ __html: consentInitScript }} />
        {/*
          TODO(AdSense): publisher ID hali yo‘q. Serverdagi .env fayliga ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
          (haqiqiy 16 raqamli ID) yozilgach, quyidagi tasdiqlash skripti avtomatik qo‘shiladi – kodni o‘zgartirish shart emas:
          <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossOrigin="anonymous"></script>
        */}
        {adsClient && (
          <>
            <meta name="google-adsense-account" content={adsClient} />
            {!adFreePage && (
              <script
                async
                src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsClient}`}
                crossOrigin="anonymous"
              />
            )}
          </>
        )}
        <link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {lang === "ru" && (
          <link rel="preload" href="/fonts/inter-cyrillic.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        )}
      </head>
      <body className="min-h-dvh font-sans antialiased">
        <I18nProvider initialLang={lang}>
          <ThemeProvider>
            <TelegramProvider>
              <AuthProvider>
                {children}
                <SiteFooter />
                <CookieConsent />
                {currentSeason() === "winter" && <Snowfall />}
              </AuthProvider>
            </TelegramProvider>
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
