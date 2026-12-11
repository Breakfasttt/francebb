/**
 * Mise en page commune de l'application BBScheme (carte 179). En attendant la relance de l'éditeur, elle n'entoure que
 * la page d'attente. Le thème vient du cookie commun à tous les services (`resolveTheme` de @bbfrance/ui) : la page
 * prend les couleurs du thème choisi sur le site ou le wiki (variables --bb-*), sans Tailwind ni composants.
 */
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { THEME_COOKIE, resolveTheme } from "@bbfrance/ui/theme";
import "@bbfrance/ui/themes.css";

export const metadata: Metadata = { title: "BBScheme — France Blood Bowl", robots: { index: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = resolveTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="fr" data-theme={theme}>
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "var(--bb-bg)", color: "var(--bb-text)" }}>{children}</body>
    </html>
  );
}
