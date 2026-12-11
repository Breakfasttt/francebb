"use client";
/**
 * Aperçu des liens vers le wiki des règles, posé une fois dans la mise en page d'une application (wiki ou site) : tout
 * lien vers une page du wiki (`data-wiki-slug`, ou adresse `<wiki>/fiche/<page>`) montre sa petite carte.
 * - À la souris : la carte apparaît après un court survol, sous le lien (ou au-dessus s'il manque de place), et reste
 *   tant que la souris est sur le lien ou sur la carte ; son titre mène à la page. Au clavier : au focus du lien,
 *   annoncée par `aria-describedby` ; Échap la ferme.
 * - Au toucher : seuls les liens pris dans un texte ([wiki] du BBCode, adresse collée) ou dans une liste de
 *   compétences (`data-wiki-preview="tap"`) ouvrent la carte dans un panneau du bas, avec « Lire la fiche » (comme
 *   Wikipédia sur téléphone). Les liens de navigation (listes, « Voir aussi ») sont suivis dès le premier appui.
 * Les cartes sont lues une fois par page puis gardées en mémoire ; au toucher, la lecture part dès l'appui. La carte
 * flottante est dessinée ici même, en position fixe (pas de portail), sous la barre du haut.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, Sheet, SheetContent } from "@bbfrance/ui";
import { readWikiPreview, wikiSlugFromLink, type WikiPreview } from "./preview";
import { WikiPreviewCard } from "./WikiPreviewCard";

const OPEN_DELAY = 350;
const CLOSE_DELAY = 250;
const CARD_WIDTH = 340;
const GAP = 8;
/** Place gardée en haut de l'écran pour la barre du haut des applications */
const TOP_RESERVE = 64;
const CARD_ID = "apercu-page-wiki";

const cache = new Map<string, Promise<WikiPreview | null>>();

function loadPreview(wikiUrl: string, slug: string): Promise<WikiPreview | null> {
  const key = `${wikiUrl}|${slug}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = fetch(`${wikiUrl}/api/apercu/${slug}`, { credentials: "omit" })
      .then((response) => (response.ok ? response.json() : null))
      .then(readWikiPreview)
      .catch(() => null);
    cache.set(key, pending);
  }
  return pending;
}

interface Target {
  slug: string;
  href: string;
  label: string;
  link: HTMLAnchorElement;
}

interface Placement {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

export interface WikiLinkPreviewsProps {
  /** Adresse publique du wiki (https://…), ou "" quand l'application est le wiki lui-même */
  wikiUrl: string;
}

export function WikiLinkPreviews({ wikiUrl }: WikiLinkPreviewsProps) {
  const base = wikiUrl.replace(/\/+$/, "");
  const [floating, setFloating] = useState<Target | null>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [sheet, setSheet] = useState<Target | null>(null);
  const [preview, setPreview] = useState<WikiPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const lastPointer = useRef<string>("mouse");
  const currentSlug = useRef<string | null>(null);

  const show = useCallback(
    (target: Target, mode: "floating" | "sheet") => {
      currentSlug.current = target.slug;
      setPreview(null);
      setLoading(true);
      if (mode === "floating") {
        setPlacement(null);
        setFloating(target);
      } else setSheet(target);
      loadPreview(base, target.slug).then((result) => {
        if (currentSlug.current !== target.slug) return;
        setPreview(result);
        setLoading(false);
      });
    },
    [base]
  );

  const hideFloating = useCallback(() => {
    window.clearTimeout(openTimer.current);
    setFloating(null);
    setPlacement(null);
    currentSlug.current = null;
  }, []);

  // Le lien survolé décrit sa carte pour les lecteurs d'écran, tant qu'elle est ouverte.
  useEffect(() => {
    if (!floating) return;
    const link = floating.link;
    link.setAttribute("aria-describedby", CARD_ID);
    return () => link.removeAttribute("aria-describedby");
  }, [floating]);

  // Carte mesurée avant d'être montrée : sous le lien si elle y tient, sinon au-dessus, sinon du côté le plus grand,
  // avec une hauteur bornée et son propre défilement.
  useLayoutEffect(() => {
    if (!floating || !cardRef.current) return;
    setPlacement(placeCard(floating.link.getBoundingClientRect(), cardRef.current.scrollHeight));
  }, [floating, preview, loading]);

  useEffect(() => {
    const targetOf = (node: EventTarget | null): Target | null => {
      if (!(node instanceof Element)) return null;
      const link = node.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.closest("[data-wiki-preview-card]")) return null;
      let slug: string | null = null;
      try {
        slug = wikiSlugFromLink(link, base, window.location.origin);
      } catch {
        slug = null;
      }
      if (!slug) return null;
      return { slug, href: link.href, label: (link.textContent ?? "").trim() || slug, link };
    };
    /** Au toucher, seuls les liens pris dans un texte ou une liste de compétences ouvrent la carte. */
    const opensOnTap = (target: Target) =>
      target.link.classList.contains("bb-wiki-link") || target.link.dataset.wikiPreview === "tap" || !target.link.dataset.wikiSlug;
    const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const cancelClose = () => window.clearTimeout(closeTimer.current);
    const scheduleClose = () => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
      closeTimer.current = window.setTimeout(hideFloating, CLOSE_DELAY);
    };
    const scheduleOpen = (target: Target) => {
      cancelClose();
      window.clearTimeout(openTimer.current);
      openTimer.current = window.setTimeout(() => show(target, "floating"), OPEN_DELAY);
    };

    const onPointerDown = (event: PointerEvent) => {
      lastPointer.current = event.pointerType;
      if (event.pointerType !== "touch") return;
      const target = targetOf(event.target);
      if (target && opensOnTap(target)) void loadPreview(base, target.slug);
    };
    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !canHover()) return;
      if (event.target instanceof Element && event.target.closest("[data-wiki-preview-card]")) {
        cancelClose();
        return;
      }
      const target = targetOf(event.target);
      if (target) scheduleOpen(target);
    };
    const onPointerOut = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const from = event.target instanceof Element ? event.target.closest("a[href], [data-wiki-preview-card]") : null;
      const to = event.relatedTarget instanceof Element ? event.relatedTarget.closest("a[href], [data-wiki-preview-card]") : null;
      if (!from || from === to || (to && from.contains(to))) return;
      if (from.matches("[data-wiki-preview-card]") || targetOf(from)) scheduleClose();
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = targetOf(event.target);
      if (target && lastPointer.current !== "touch" && canHover()) scheduleOpen(target);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (targetOf(event.target)) scheduleClose();
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (lastPointer.current !== "touch" && canHover()) return;
      const target = targetOf(event.target);
      if (!target || !opensOnTap(target)) return;
      event.preventDefault();
      hideFloating();
      show(target, "sheet");
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") hideFloating();
    };
    const onScroll = () => hideFloating();

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("pointerout", onPointerOut);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerout", onPointerOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
    };
  }, [base, hideFloating, show]);

  return (
    <>
      {floating && (
        <div
          ref={cardRef}
          id={CARD_ID}
          data-wiki-preview-card=""
          className="fixed z-[var(--z-index-dropdown)] overflow-y-auto rounded-bb-md border border-bb-border bg-bb-surface shadow-bb"
          style={placement ? { ...placement } : { top: 0, left: 0, width: CARD_WIDTH, visibility: "hidden" }}
        >
          <WikiPreviewCard preview={preview} fallbackTitle={floating.label} href={floating.href} loading={loading} />
        </div>
      )}
      <Sheet
        open={sheet !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSheet(null);
            currentSlug.current = null;
          }
        }}
      >
        {sheet && (
          <SheetContent side="bottom" title={preview?.title ?? sheet.label} hideTitle>
            <div className="flex flex-col gap-4 pb-4">
              <div className={loading ? "min-h-56" : undefined}>
                <WikiPreviewCard preview={preview} fallbackTitle={sheet.label} loading={loading} />
              </div>
              <div className="px-4">
                <Button asChild variant="primary" size="tap" className="w-full">
                  <a href={sheet.href}>Lire la fiche</a>
                </Button>
              </div>
            </div>
          </SheetContent>
        )}
      </Sheet>
    </>
  );
}

/** Place la carte sous le lien si elle y tient, sinon au-dessus, sinon du côté le plus grand, sans sortir de l'écran. */
function placeCard(rect: DOMRect, height: number): Placement {
  const width = Math.min(CARD_WIDTH, window.innerWidth - 2 * GAP);
  const left = Math.min(Math.max(GAP, rect.left), window.innerWidth - width - GAP);
  const roomBelow = window.innerHeight - rect.bottom - 2 * GAP;
  const roomAbove = rect.top - TOP_RESERVE - 2 * GAP;
  if (height <= roomBelow || roomBelow >= roomAbove) return { top: rect.bottom + GAP, left, width, maxHeight: Math.max(120, roomBelow) };
  return { bottom: window.innerHeight - rect.top + GAP, left, width, maxHeight: Math.max(120, roomAbove) };
}
