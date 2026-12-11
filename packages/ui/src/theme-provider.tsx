"use client";
/**
 * Thème actif d'un service (attribut `data-theme` de <html>) et la fonction pour le changer, communs au site, au wiki
 * et à BBScheme. Le serveur lit le cookie commun (`resolveTheme`) et envoie la page déjà dans le bon thème
 * (`initialTheme`, ADR 0005) ; un changement s'affiche tout de suite, puis il est écrit dans le cookie, partagé entre
 * les services quand `cookieDomain` est réglé. Les autres onglets ouverts suivent le changement (mémoire du navigateur).
 * Ce qui dépend d'un service (enregistrer le thème dans le profil du site) se branche avec `onThemeChange`.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { THEME_LIST } from "./themes/themeList";
import { isThemeId, themeCookieString } from "./theme";

interface ThemeContextValue {
  theme: string;
  setTheme: (theme: string) => void;
  themes: string[];
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
const STORAGE_KEY = "theme";

export function ThemeProvider({
  children,
  initialTheme,
  cookieDomain,
  onThemeChange,
}: {
  children: ReactNode;
  /** Thème lu par le serveur (cookie commun, sinon profil, sinon thème par défaut) */
  initialTheme: string;
  /** Domaine parent du cookie (ex. .breakyt.fr) pour partager le thème entre les services ; absent : ce service seul */
  cookieDomain?: string;
  /** Appelé après un choix fait sur ce service (le site l'enregistre dans le profil du membre) */
  onThemeChange?: (theme: string) => void;
}) {
  // Choix fait à l'instant (dans cet onglet ou un autre), valable tant que le serveur n'a pas renvoyé un autre thème
  const [picked, setPicked] = useState<{ theme: string; base: string } | null>(null);
  const theme = picked && picked.base === initialTheme ? picked.theme : initialTheme;

  // Un thème choisi dans un autre onglet s'applique ici aussi
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && isThemeId(event.newValue)) setPicked({ theme: event.newValue, base: initialTheme });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [initialTheme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      document.cookie = themeCookieString(theme, { domain: cookieDomain, secure: window.location.protocol === "https:" });
    } catch {
      // Cookies refusés : le thème reste appliqué pour cette page
    }
  }, [theme, cookieDomain]);

  const setTheme = useCallback(
    (next: string) => {
      if (!isThemeId(next)) return;
      setPicked({ theme: next, base: initialTheme });
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Mémoire du navigateur indisponible : les autres onglets ne suivront pas
      }
      onThemeChange?.(next);
    },
    [initialTheme, onThemeChange]
  );

  const value = useMemo(() => ({ theme, setTheme, themes: THEME_LIST.map((item) => item.id) }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme doit être utilisé dans un ThemeProvider");
  return context;
}
