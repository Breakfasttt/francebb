/** Texte BBCode du wiki : les liens [wiki=…] deviennent des liens ordinaires, puis le rendu BBCode partagé s'applique. */
import { BBCodeContent } from "@bbfrance/bbcode/react";
import { expandWikiLinks } from "@/lib/wikiText";

export default function WikiText({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  return <BBCodeContent content={expandWikiLinks(text)} className={className} />;
}
