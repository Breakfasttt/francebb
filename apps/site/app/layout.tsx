import { getSession } from "@/lib/authGuard";
import AuthProvider from "@/common/components/AuthProvider/AuthProvider";
import BannedRedirect from "@/common/components/BannedRedirect/BannedRedirect";
import { UserRole, isModerator, getRolePower, ROLE_POWER } from "@/lib/roles";
import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { Toaster } from "@bbfrance/ui";
import { cookies } from "next/headers";
import { THEME_COOKIE } from "@/lib/themes";
import { resolveTheme, safeCookieDomain } from "@bbfrance/ui/theme";
import { ThemeProvider } from "@/common/components/ThemeProvider/ThemeProvider";
import AppShell from "@/common/components/AppShell/AppShell";
import NewLookBanner from "@/common/components/AppShell/NewLookBanner";
import { getNavCounts } from "@/common/components/AppShell/navCounts";
import { BBCodeInteractions } from "@bbfrance/bbcode/react";
import { WikiLinkPreviews } from "@bbfrance/wiki-preview";
import NavigationProgress from "@/common/components/NavigationProgress/NavigationProgress";
import InAppHistoryTracker from "@/common/components/BackButton/InAppHistoryTracker";
import { Suspense } from "react";
import "./tailwind.css";


// Police du site (DESIGN.md) : Archivo variable (graisse 100-900, largeur 62-125 %), servie par le site lui-même
// (licence libre OFL, app/fonts/). La largeur donne deux voix avec un seul fichier : texte normal et titres condensés
// (font-bb-display, font-bb-heading). Aucune donnée de visiteur ne part chez Google. La variable CSS --font-bb est lue
// par les variables v2 (--bb-font-sans, packages/ui/src/tokens.css).
const siteFont = localFont({
  src: "./fonts/archivo-latin-var.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-bb",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

/** Lien du pied de page : discret, souligné au survol. */
const footerLinkClass = "inline-flex items-center gap-1.5 py-1 text-bb-nav-text no-underline opacity-85 hover:text-bb-nav-active hover:underline hover:opacity-100";

export const metadata: Metadata = {
  title: "FranceBB - Tournois de Blood Bowl en France",
  description: "La plateforme de référence pour les tournois de Blood Bowl en France.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();

  // Rôle, bannissement et thème viennent de la session (cookie), sans requête en base : le callback jwt
  // d'auth.ts les relit en base à chaque lecture de la session (carte 069).
  const user = session?.user;
  const userRole = (user?.role as UserRole | undefined) ?? "COACH";
  const isBanned = user?.isBanned ?? false;
  // Thème : le cookie `bbfrance_theme`, commun au site, au wiki et à BBScheme (option A du 11/12/2026), sinon le thème
  // du profil, sinon le thème par défaut. La page arrive déjà dans ce thème (carte 147, ADR 0005). La mise en page lit
  // déjà le cookie de session : lire ce cookie-là ne change rien à la façon dont les pages sont calculées.
  const userTheme = resolveTheme((await cookies()).get(THEME_COOKIE)?.value, user?.theme);
  const themeCookieDomain = safeCookieDomain(process.env.THEME_COOKIE_DOMAIN);

  const isMod = isModerator(userRole);
  const isAdmin = getRolePower(userRole) >= ROLE_POWER.ADMIN;
  // Compteurs de la barre de navigation : la promesse est transmise sans l'attendre, pour ne pas retarder la page
  const navCounts = user?.id ? getNavCounts(user.id, isMod) : undefined;

  return (
    <html lang="fr" data-theme={userTheme} className={siteFont.variable} suppressHydrationWarning>
      <body suppressHydrationWarning className="flex min-h-screen flex-col">
        {/* Lien « Aller au contenu » (carte 189) : caché, il apparaît en haut à gauche dès qu'on arrive dessus avec la
            touche Tabulation (c'est le premier élément de la page), et permet de sauter la barre de navigation pour aller droit au contenu de la page. */}
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9000] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-bb-md focus:bg-bb-accent focus:px-4 focus:font-bb-sans focus:font-semibold focus:text-bb-on-accent focus:outline-2 focus:outline-offset-2 focus:outline-bb-focus"
        >
          Aller au contenu
        </a>

        <ThemeProvider initialTheme={userTheme} cookieDomain={themeCookieDomain} profileTheme={user?.theme || undefined}>
        <AuthProvider session={session}>
        <BannedRedirect isBanned={isBanned} />
          <Toaster />
          <BBCodeInteractions />
          {/* Aperçu des pages du wiki des règles au survol d'un lien [wiki] (carte 229), si l'adresse du wiki est réglée */}
          {process.env.NEXT_PUBLIC_WIKI_URL && <WikiLinkPreviews wikiUrl={process.env.NEXT_PUBLIC_WIKI_URL} />}
          {/* Barre de progression en haut de l'écran pendant une navigation (carte 188). Suspense : la barre lit
              l'adresse de la page (useSearchParams), ce que Next.js demande d'isoler ainsi. */}
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          {/* Pages du site visitées dans l'onglet : le bouton retour s'en sert pour ne pas faire quitter le site (carte 196) */}
          <InAppHistoryTracker />
          
          <AppShell
            user={user ? { id: user.id, name: user.name, image: user.image } : null}
            hubLogout={!!session?.hubLogout}
            isAdmin={isAdmin}
            isMod={isMod}
            counts={navCounts}
          />

          <main id="contenu" tabIndex={-1} className="main-layout-wrapper outline-none">
            {user?.id ? <NewLookBanner isLoggedIn /> : null}
            {children}
          </main>
          
          {/* Pied de page, sur ordinateur seulement (sur téléphone, ces liens sont dans le panneau « Plus »).
              Collé en bas de l'écran (sticky) tout en gardant sa place à la fin du flux : il reste visible pendant le
              défilement, et la fin de la page remonte toujours au-dessus de lui (un pied « fixed » la cachait, carte 220). */}
          <footer className="sticky bottom-0 z-[var(--z-index-nav)] hidden items-center justify-center gap-6 border-t border-bb-nav-border bg-bb-nav-bg px-4 py-2 font-bb-sans text-sm text-bb-nav-text lg:flex">
            <Link href="/mentions-legales" className={footerLinkClass}>
              Mentions légales
            </Link>
            <Link href="/statistiques" className={footerLinkClass}>
              Statistiques
            </Link>
          </footer>

        </AuthProvider>
      </ThemeProvider>
    </body>
  </html>
  );
}
