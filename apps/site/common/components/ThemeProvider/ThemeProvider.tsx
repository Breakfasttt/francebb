"use client";

/**
 * Thème du site : le fournisseur commun de `@bbfrance/ui` (cookie partagé entre le site, le wiki et BBScheme), plus
 * la copie dans le profil du membre connecté. Le thème affiché est la référence (option A du 11/12/2026) : choisi ici
 * ou sur un autre service, il est recopié dans le profil s'il en diffère, pour qu'un nouvel appareil démarre dessus.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { ThemeProvider as SharedThemeProvider, useTheme } from "@bbfrance/ui";
import { updateTheme } from "@/app/profile/actions";

export { useTheme };

/** Recopie le thème affiché dans le profil du membre connecté quand ils diffèrent (une fois par thème). */
function ProfileThemeSync({ profileTheme }: { profileTheme: string }) {
  const { theme } = useTheme();
  const { update: refreshSession } = useSession();
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (theme === profileTheme || sent.current === theme) return;
    sent.current = theme;
    updateTheme(theme).then((result) => {
      if (result.success) void refreshSession();
    });
  }, [theme, profileTheme, refreshSession]);
  return null;
}

export function ThemeProvider({ children, initialTheme, cookieDomain, profileTheme }: { children: ReactNode; initialTheme: string; cookieDomain?: string; profileTheme?: string }) {
  return (
    <SharedThemeProvider initialTheme={initialTheme} cookieDomain={cookieDomain}>
      {profileTheme && <ProfileThemeSync profileTheme={profileTheme} />}
      {children}
    </SharedThemeProvider>
  );
}
