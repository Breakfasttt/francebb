"use client";
/**
 * Image d'une fiche (carte 229) : le wiki n'héberge rien, l'image reste sur ImgBB ou sur un site de Games Workshop.
 * Pour une image de Games Workshop : crédit « © Games Workshop » et lien vers la page d'origine. Si l'adresse ne
 * répond plus, l'image disparaît sans laisser de cadre vide.
 */
import { useState } from "react";
import { isGwImageUrl } from "@bbfrance/wiki-preview/images";

export default function WikiImage({ src, alt, caption, source, className }: { src: string; alt: string; caption?: string; source?: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return null;
  const gw = isGwImageUrl(src);
  return (
    <figure className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element -- image laissée sur ImgBB ou un site de Games Workshop */}
      <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="mx-auto max-h-72 w-auto rounded-bb-sm object-contain" />
      {(caption || gw) && (
        <figcaption className="mt-2 text-center text-xs text-bb-text-muted">
          {caption}
          {caption && gw && " · "}
          {gw && (source ? <a href={source} target="_blank" rel="noopener noreferrer" className="no-underline hover:text-bb-accent-text hover:underline">© Games Workshop ↗</a> : "© Games Workshop")}
        </figcaption>
      )}
    </figure>
  );
}
