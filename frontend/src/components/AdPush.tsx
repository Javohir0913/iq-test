"use client";

import { useEffect } from "react";

// <ins class="adsbygoogle"> chizilgach, AdSense'ga blokni to‘ldirishni buyuradi
export function AdPush() {
  useEffect(() => {
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {
      /* reklama bloklangan bo‘lsa – e’tiborsiz */
    }
  }, []);
  return null;
}
