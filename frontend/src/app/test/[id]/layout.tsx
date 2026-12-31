import type { Metadata } from "next";
import { AdFreeGuard } from "@/components/AdFreeGuard";

// Shaxsiy sahifa – qidiruv tizimlariga chiqmaydi
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Test sahifasi to‘liq reklamasiz (javob tugmalari yonida tasodifiy bosish xavfi – AdSense qoidalari)
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AdFreeGuard />
      {children}
    </>
  );
}
