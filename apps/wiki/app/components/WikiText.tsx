/**
 * Texte BBCode du wiki : les ajouts de la FAQ ([faq], [errata]) sont convertis, puis le rendu BBCode partagé
 * s'applique ; il fait des balises [wiki=…] des liens relatifs vers les pages du wiki.
 */
import { BBCodeContent } from "@bbfrance/bbcode/react";
import { expandWikiMarkup } from "@/lib/wikiText";

export default function WikiText({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  // Largeur de lecture bornée (environ 75 caractères) : sur ordinateur, une ligne trop longue se lit mal
  // (le composant partagé fixe sa largeur en style en ligne : la borne va sur un conteneur autour)
  return (
    <div className="wiki-prose max-w-[60ch]">
      <BBCodeContent content={expandWikiMarkup(text)} className={className} wikiBaseUrl="" />
    </div>
  );
}
