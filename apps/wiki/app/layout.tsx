/**
 * Mise en page du wiki des règles (carte 229) : même habillage que le site et le hub (police Archivo servie par le
 * wiki, licence OFL dans app/fonts/, barre du haut du thème). Le thème vient du cookie commun à tous les services (`resolveTheme` de @bbfrance/ui) : la page
 * arrive déjà dans le thème choisi sur le site ou ici, « Saison 3 » sinon.
 */
import type { Metadata } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import { ThemeProvider, Toaster } from "@bbfrance/ui";
import { THEME_COOKIE, resolveTheme, safeCookieDomain } from "@bbfrance/ui/theme";
import { BBCodeInteractions } from "@bbfrance/bbcode/react";
import { WikiLinkPreviews } from "@bbfrance/wiki-preview";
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
  title: { default: "Règles de Blood Bowl — WikiFranceBB", template: "%s — WikiFranceBB" },
  description: "Les règles de Blood Bowl 2025, la FAQ de Games Workshop et les recommandations de la NAF, page par page.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = resolveTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="fr" data-theme={theme} className={wikiFont.variable}>
      <body className="flex min-h-dvh flex-col">
        <ThemeProvider initialTheme={theme} cookieDomain={safeCookieDomain(process.env.THEME_COOKIE_DOMAIN)}>
        <WikiHeader />
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="border-t border-bb-nav-border bg-bb-nav-bg px-4 py-4 text-center text-sm text-bb-nav-text">
          <p>Règles de Blood Bowl © Games Workshop, reprises avec leur source. Recommandations © NAF.</p>
          <p className="mt-1">Wiki de la communauté FranceBB, non officiel.</p>
        </footer>
        <Toaster />
        <BBCodeInteractions />
        {/* Petite carte d'une page au survol de son lien (au toucher : panneau avec « Ouvrir la page ») */}
        <WikiLinkPreviews wikiUrl="" />
        </ThemeProvider>
      </body>
    </html>
  );
}
