/**
 * Mise en page du wiki des règles (carte 229) : même habillage que le site et le hub (police Archivo servie par le
 * wiki, licence OFL dans app/fonts/, barre du haut du thème, thème par défaut « Saison 3 » posé par packages/ui).
 */
import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "@bbfrance/ui";
import { BBCodeInteractions } from "@bbfrance/bbcode/react";
import WikiHeader from "./components/WikiHeader";
import "./globals.css";

const wikiFont = localFont({
  src: "./fonts/archivo-latin-var.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-bb",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

export const metadata: Metadata = {
  title: { default: "Règles de Blood Bowl — FranceBB", template: "%s — Règles FranceBB" },
  description: "Les règles de Blood Bowl 2025, la FAQ de Games Workshop et les recommandations de la NAF, page par page.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={wikiFont.variable}>
      <body className="flex min-h-dvh flex-col">
        <WikiHeader />
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="border-t border-bb-nav-border bg-bb-nav-bg px-4 py-4 text-center text-sm text-bb-nav-text">
          <p>Règles de Blood Bowl © Games Workshop, reprises avec leur source. Recommandations © NAF.</p>
          <p className="mt-1">Wiki de la communauté FranceBB, non officiel.</p>
        </footer>
        <Toaster />
        <BBCodeInteractions />
      </body>
    </html>
  );
}
