"use client";
/**
 * Choix du thème (ADR 0006), commun à tous les services : une ligne d'au moins 44 pixels par thème, avec un aperçu
 * de ses couleurs (fond de page, carte, accent). Ces couleurs sont écrites en ligne : chaque aperçu montre un autre
 * thème que le thème affiché, il ne peut donc pas utiliser ses variables (exception prévue par le skill ui).
 * Le thème s'applique tout de suite (`useTheme`) ; un service qui l'enregistre ailleurs (profil du site) le fait par
 * `onThemeChange` de `ThemeProvider`.
 */
import { Button } from "./button";
import { cn } from "./cn";
import { useTheme } from "./theme-provider";
import { THEME_LIST } from "./themes/themeList";

function Swatch({ swatch }: { swatch: { bg: string; surface: string; accent: string } }) {
  return (
    <span aria-hidden="true" className="relative size-7 shrink-0 overflow-hidden rounded-bb-sm border border-bb-border" style={{ background: swatch.bg }}>
      <span className="absolute inset-x-1 top-1 h-2.5 rounded-[3px]" style={{ background: swatch.surface }} />
      <span className="absolute right-1 bottom-1 left-1 h-2 rounded-[3px]" style={{ background: swatch.accent }} />
    </span>
  );
}

export function ThemePicker({ label = "Thème", busy = false }: { label?: string; busy?: boolean }) {
  const { theme, setTheme } = useTheme();
  return (
    <div role="radiogroup" aria-label={label} aria-busy={busy} className="flex flex-col overflow-hidden rounded-bb-md border border-bb-border bg-bb-bg">
      {THEME_LIST.map((item) => {
        const checked = item.id === theme;
        return (
          <Button
            key={item.id}
            type="button"
            variant="quiet"
            role="radio"
            aria-checked={checked}
            onClick={() => item.id !== theme && setTheme(item.id)}
            className={cn(
              "h-auto min-h-11 w-full justify-start gap-3 rounded-none border-0 border-b border-bb-border px-3 text-left text-sm font-semibold text-bb-text last:border-b-0 hover:bg-bb-surface-2",
              checked && "bg-bb-accent-soft"
            )}
          >
            <Swatch swatch={item.swatch} />
            <span className="min-w-0 flex-1">{item.label}</span>
            {checked && (
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-bb-accent-text">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            )}
          </Button>
        );
      })}
    </div>
  );
}
