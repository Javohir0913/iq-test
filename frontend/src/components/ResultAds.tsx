"use client";

import { createContext, useContext } from "react";

// Natija sahifasi klient komponenti, reklama bloki esa serverda (env o‘qiydi) chiziladi:
// layout tayyor bloklarni shu kontekst orqali uzatadi, sahifa ularni kerakli joyga qo‘yadi.
interface ResultAdsValue {
  top: React.ReactNode;
  bottom: React.ReactNode;
}

const Ctx = createContext<ResultAdsValue>({ top: null, bottom: null });

export function ResultAdsProvider({ top, bottom, children }: ResultAdsValue & { children: React.ReactNode }) {
  return <Ctx.Provider value={{ top, bottom }}>{children}</Ctx.Provider>;
}

export function useResultAds() {
  return useContext(Ctx);
}
