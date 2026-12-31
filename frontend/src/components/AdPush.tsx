"use client";

import { useEffect } from "react";

// <ins class="adsbygoogle"> chizilgach, AdSense'ga blokni to‘ldirishni buyuradi.
// /test sahifasi reklama skriptisiz yuklanadi; undan natija sahifasiga o‘tilganda skript shu yerda qo‘shiladi.
export function AdPush({ client }: { client: string }) {
  useEffect(() => {
    try {
      if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
        const s = document.createElement("script");
        s.async = true;
        s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
        s.crossOrigin = "anonymous";
        document.head.appendChild(s);
      }
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {
      /* reklama bloklangan bo‘lsa – e’tiborsiz */
    }
  }, [client]);
  return null;
}
