import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PeruAds | Monitoreo de radio",
  description: "Monitoreo de publicidad radial para Brandia.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
