// Matnli sahifalar (maxfiylik, shartlar, biz haqimizda, aloqa) uchun umumiy qolip – server komponenti
import { Header } from "@/components/Header";
import { AdSlot } from "@/components/AdSlot";
import { translate, translateList, type Lang } from "@/i18n/core";

export interface DocSection {
  h: string;
  p?: string[];
  ul?: string[];
}

const URL_RE = /(https?:\/\/[^\s)]+[^\s).,;])/g;

/** Matndagi URL'larni havolaga aylantiradi */
export function RichText({ text }: { text: string }) {
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="break-words font-medium text-ink underline underline-offset-2 hover:text-accent">
            {part.replace(/^https?:\/\//, "")}
          </a>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function DocSections({ sections }: { sections: DocSection[] }) {
  return (
    <>
      {sections.map((s, i) => (
        <section key={i} className="mt-10">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{s.h}</h2>
          {s.p?.map((p, j) => (
            <p key={j} className="mt-3 leading-relaxed text-ink/80">
              <RichText text={p} />
            </p>
          ))}
          {s.ul && (
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-ink/80 marker:text-accent">
              {s.ul.map((li, j) => (
                <li key={j}>
                  <RichText text={li} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  );
}

export function DocPage({ lang, ns, children }: { lang: Lang; ns: string; children?: React.ReactNode }) {
  const t = (k: string) => translate(lang, `${ns}.${k}`);
  const sections = translateList<DocSection>(lang, `${ns}.sections`);
  const updated = translate(lang, `${ns}.updated`);
  return (
    <>
      <Header />
      <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-16">
        <article>
          <header>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h1>
            {updated !== `${ns}.updated` && <p className="mt-3 text-sm text-muted">{updated}</p>}
            <p className="mt-5 text-lg leading-relaxed text-muted">
              <RichText text={t("intro")} />
            </p>
          </header>
          {children}
          <DocSections sections={sections} />
        </article>
      </main>
      <AdSlot placement="content" lang={lang} />
    </>
  );
}
