"use client";
/**
 * Affichage d'un texte BBCode (forum, articles, messagerie, wiki…) : le texte passe par `parseBBCode`, qui produit
 * du HTML sûr, puis deux éléments personnalisés sont montés dans ce HTML :
 * - `bb-twitch` : cadre d'accord puis lecteur Twitch (TwitchEmbed) ;
 * - `bb-scheme` : lecteur de schéma BBScheme. Le paquet ne sait pas où lire un schéma : l'application donne la
 *   fonction `loadBoard` (sur le site, l'action serveur `getBoardState`). Sans elle, le lecteur dit « Schéma indisponible ».
 * Les éléments personnalisés sont déclarés une seule fois pour toute la page : la dernière fonction `loadBoard` reçue
 * est gardée dans une variable du module.
 */
import React, { useEffect } from "react";
import { BBSchemePlayer, type BoardStateResult } from "@bbfrance/bbscheme-player";
import { parseBBCode, type QuoteStatusMap } from "../parser";
import TwitchEmbed from "../twitch/TwitchEmbed";

export type BoardLoader = (id: string) => Promise<BoardStateResult>;

export interface BBCodeContentProps {
  content: string;
  quoteStatusMap?: QuoteStatusMap;
  currentUserId?: string;
  style?: React.CSSProperties;
  className?: string;
  /** Lecture d'un schéma BBScheme ; sans elle, les schémas sont affichés comme indisponibles. */
  loadBoard?: BoardLoader;
  /** Adresse du wiki des règles pour la balise [wiki] (voir `BBCodeOptions`) ; absente : texte sans lien. */
  wikiBaseUrl?: string;
}

const unavailableBoard: BoardLoader = async () => ({ success: false });
let currentBoardLoader: BoardLoader = unavailableBoard;

/** Monte un composant React dans un élément personnalisé, et le démonte quand l'élément quitte la page. */
function defineReactElement(tag: string, render: (element: HTMLElement) => React.ReactNode | null) {
  if (typeof window === "undefined" || customElements.get(tag)) return;
  customElements.define(tag, class extends HTMLElement {
    private root: { render: (node: React.ReactNode) => void; unmount: () => void } | null = null;

    connectedCallback() {
      const node = render(this);
      if (!node) return;
      import("react-dom/client").then(({ createRoot }) => {
        if (!this.root) {
          this.root = createRoot(this);
          this.root.render(node);
        }
      });
    }

    disconnectedCallback() {
      if (this.root) {
        const r = this.root;
        this.root = null;
        setTimeout(() => r.unmount(), 0);
      }
    }
  });
}

const BBCodeContent: React.FC<BBCodeContentProps> = ({ content, quoteStatusMap, currentUserId, style, className, loadBoard, wikiBaseUrl }) => {
  useEffect(() => {
    if (loadBoard) currentBoardLoader = loadBoard;
  }, [loadBoard]);

  useEffect(() => {
    defineReactElement("bb-twitch", (element) => {
      const kind = element.getAttribute("data-kind");
      const id = element.getAttribute("data-id");
      if (!id || (kind !== "channel" && kind !== "video" && kind !== "clip")) return null;
      return <TwitchEmbed target={{ kind, id }} />;
    });
    defineReactElement("bb-scheme", (element) => {
      const boardId = element.getAttribute("data-board-id");
      if (!boardId) return null;
      const layout = element.getAttribute("data-layout");
      return <BBSchemePlayer boardId={boardId} layout={layout || "horizontal"} loadBoard={(id) => currentBoardLoader(id)} />;
    });
  }, []);

  if (!content) return null;

  const html = parseBBCode(content, quoteStatusMap, currentUserId, { wikiBaseUrl });

  return (
    <div
      className={`bbcode-content-wrapper ${className || ""}`}
      style={{ ...style, maxWidth: "100%", overflow: "hidden" }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

export default BBCodeContent;
