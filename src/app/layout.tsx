import type { Metadata } from "next";
import { LanguageProvider } from "@/components/language";
import "./globals.css";
export const metadata: Metadata = { title: "MALLA B Premier League – Season 2", description: "Register as a player for MALLA B Premier League Season 2." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><LanguageProvider>{children}</LanguageProvider></body></html>;
}
