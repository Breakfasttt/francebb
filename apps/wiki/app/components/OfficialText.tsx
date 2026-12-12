/**
 * Texte officiel d'une page (carte 229), sorti de la page d'une fiche pour servir aussi à la page d'une rubrique
 * (carte 232) : texte mot pour mot, ou sa traduction, ou la mention du retrait si le texte de Games Workshop est masqué.
 */
import { hasFaqMarks, mentionsBookFigure, splitLede } from "@/lib/wikiText";
import WikiText from "./WikiText";

type Revision = { officialText: string; translation: string; sourceKind: string; sourceRef: string };

export function isGw(kind: string) {
  return kind === "GW_BOOK" || kind === "GW_FAQ";
}

/**
 * Texte officiel, sa traduction, ou la mention du retrait si le texte de Games Workshop est masqué. Un texte officiel
 * en anglais (FAQ récente, NAF, Spike!) a une traduction : elle s'affiche en premier, l'anglais d'origine reste à
 * déplier dessous et fait foi.
 */
export default function OfficialText({ revision, gwHidden }: { revision: Revision; gwHidden: boolean }) {
  const hidden = gwHidden && isGw(revision.sourceKind);
  if (hidden) return <p className="text-bb-text-muted">Le texte de Games Workshop n&apos;est plus affiché ici. Reporte-toi à ton livre de règles.</p>;
  const legend = hasFaqMarks(revision.officialText) && (
    <p className="text-sm text-bb-text-muted">
      Passages surlignés : ajouts de la FAQ de Games Workshop. <span className="font-semibold">FAQ</span> : commentaire de conception ; <span className="font-semibold">Errata</span> : règle corrigée. Sans date, ils viennent de la FAQ de mai 2026, intégrée au livre ; datés (novembre 2026), ils traduisent une FAQ publiée en anglais seulement, et l&apos;historique en bas de page montre l&apos;avant et l&apos;après.
    </p>
  );
  if (revision.translation) {
    return (
      <div className="flex flex-col gap-2 border-l-2 border-bb-border pl-4">
        <p className="text-xs font-semibold text-bb-text-muted">Traduction non officielle : le texte anglais d&apos;origine, dessous, fait foi.</p>
        <WikiText text={revision.translation} />
        <details>
          <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-bb-text">Texte anglais d&apos;origine</summary>
          <div lang="en" className="flex flex-col gap-2">
            <WikiText text={revision.officialText} />
            {legend}
          </div>
        </details>
      </div>
    );
  }
  const { lede, rest } = splitLede(revision.officialText);
  const figures = mentionsBookFigure(revision.officialText) && (
    <p className="text-sm text-bb-text-muted">
      Les schémas et les icônes du livre ne sont pas repris ici{revision.sourceRef && !/^https:/.test(revision.sourceRef) ? ` : reporte-toi au livre, ${revision.sourceRef}` : ""}.
    </p>
  );
  return (
    <div className="flex flex-col gap-2 border-l-2 border-bb-border pl-4">
      {lede && (
        <>
          {/* Sur téléphone, le chapeau d'ambiance se replie : la règle commence dans le premier écran */}
          <details className="lg:hidden">
            <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-bb-text">Lire l&apos;introduction</summary>
            <WikiText text={`[i]${lede}[/i]`} />
          </details>
          <div className="max-lg:hidden">
            <WikiText text={`[i]${lede}[/i]`} />
          </div>
        </>
      )}
      <WikiText text={rest} />
      {figures}
      {legend}
    </div>
  );
}

