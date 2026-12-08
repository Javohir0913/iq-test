import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { I18nProvider } from "@/i18n";
import { LANG_COOKIE, toLang, translate, type Lang } from "@/i18n/core";
import { ThemeProvider } from "@/lib/theme";
import { themeInitScript } from "@/lib/themeScript";
import { AuthProvider } from "@/lib/auth";
import { TelegramProvider } from "@/lib/telegram";
import { currentSeason } from "@/lib/season";
import { Snowfall } from "@/components/Snowfall";

async function getLang(): Promise<Lang> {
  return toLang((await cookies()).get(LANG_COOKIE)?.value);
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: translate(lang, "meta.title"),
    description: translate(lang, "meta.description"),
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
  return (
    <html lang={lang} data-season={currentSeason() ?? undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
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
                {currentSeason() === "winter" && <Snowfall />}
              </AuthProvider>
            </TelegramProvider>
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
