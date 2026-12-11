"use client";
/**
 * Affichage BBCode du site : le composant du paquet @bbfrance/bbcode, branché sur la lecture des schémas BBScheme
 * par le serveur du site (action `getBoardState`, réglage BBSCHEME_URL, carte 179), et sur l'adresse du wiki des
 * règles pour la balise [wiki] (NEXT_PUBLIC_WIKI_URL, carte 229).
 */
import { BBCodeContent as SharedBBCodeContent, type BBCodeContentProps } from "@bbfrance/bbcode/react";
import { getBoardState } from "@/app/bbschemeBoardActions";

export default function BBCodeContent(props: Omit<BBCodeContentProps, "loadBoard" | "wikiBaseUrl">) {
  return <SharedBBCodeContent {...props} loadBoard={getBoardState} wikiBaseUrl={process.env.NEXT_PUBLIC_WIKI_URL || undefined} />;
}
