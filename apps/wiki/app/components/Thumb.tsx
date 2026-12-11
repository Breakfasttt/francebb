"use client";
/**
 * Petite image d'une fiche (accueil, listes) : l'image reste sur ImgBB ou un site de Games Workshop. Si l'adresse ne
 * répond plus, la vignette disparaît, sans cadre vide.
 */
import { useState } from "react";

export default function Thumb({ src, className }: { src: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return null;
  // eslint-disable-next-line @next/next/no-img-element -- image laissée sur ImgBB ou un site de Games Workshop
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className={className} />;
}
