"use client";

import { useEffect } from "react";

// /test sahifasi reklamasiz bo‘lishi shart. Sahifaga sayt ichidan (SPA) o‘tilganda oldingi sahifadagi
// AdSense skripti xotirada qoladi; shunda sahifa bir marta to‘liq qayta yuklanadi – server /test uchun
// skriptni umuman bermaydi. Taymer serverda yuradi, javoblar saqlangan – qayta yuklash xavfsiz.
export function AdFreeGuard() {
  useEffect(() => {
    const key = `adfree:${window.location.pathname}`;
    if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
      try {
        sessionStorage.removeItem(key); // toza yuklandi – keyingi safar yana tekshiriladi
      } catch {
        /* e’tiborsiz */
      }
      return;
    }
    try {
      if (sessionStorage.getItem(key)) return; // cheksiz qayta yuklanishdan himoya
      sessionStorage.setItem(key, "1");
    } catch {
      return;
    }
    window.location.replace(window.location.href);
  }, []);
  return null;
}
