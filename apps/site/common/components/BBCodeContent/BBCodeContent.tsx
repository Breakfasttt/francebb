"use client";
/**
 * Affichage BBCode du site : le composant du paquet @bbfrance/bbcode, branché sur la lecture des schémas BBScheme
 * par le serveur du site (action `getBoardState`, réglage BBSCHEME_URL, carte 179).
 */
import { BBCodeContent as SharedBBCodeContent, type BBCodeContentProps } from "@bbfrance/bbcode/react";
import { getBoardState } from "@/app/bbschemeBoardActions";

export default function BBCodeContent(props: Omit<BBCodeContentProps, "loadBoard">) {
  return <SharedBBCodeContent {...props} loadBoard={getBoardState} />;
}
