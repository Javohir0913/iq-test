import type { Metadata } from "next";

// Shaxsiy sahifa – qidiruv tizimlariga chiqmaydi
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
