import type { Metadata } from "next";
import { AdSlot } from "@/components/AdSlot";
import { serverLang } from "@/lib/serverApi";

// Shaxsiy sahifa – qidiruv tizimlariga chiqmaydi
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Reklama joyi natija kontentidan KEYIN, tugmalardan alohida blokda
export default async function ResultLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <AdSlot placement="result" lang={await serverLang()} />
    </>
  );
}
