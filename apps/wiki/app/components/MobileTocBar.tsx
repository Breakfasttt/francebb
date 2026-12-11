"use client";
/**
 * Sommaire d'une longue page sur téléphone : une barre collée sous la barre du haut, toujours à portée de pouce
 * pendant la lecture ; un appui ouvre la liste des parties et des intertitres, un choix y saute et la referme.
 */
import { useState } from "react";
import { ListTree } from "lucide-react";
import { Button, Sheet, SheetContent } from "@bbfrance/ui";
import type { TocItem } from "./TableOfContents";

export default function MobileTocBar({ items }: { items: TocItem[] }) {
  const [open, setOpen] = useState(false);
  const count = items.reduce((total, item) => total + 1 + (item.children?.length ?? 0), 0);
  const close = () => setOpen(false);
  return (
    <>
      <div className="sticky top-14 z-[var(--z-index-page-content)] -mx-3 border-b border-bb-border bg-bb-bg/95 px-3 backdrop-blur-[var(--bb-glass-blur)] lg:hidden">
        <Button
          type="button"
          variant="quiet"
          onClick={() => setOpen(true)}
          className="flex h-auto min-h-11 w-full items-center justify-start gap-2 rounded-none px-0 text-left font-bb-heading text-sm text-bb-text hover:bg-transparent"
          aria-haspopup="dialog"
        >
          <ListTree size={18} aria-hidden="true" className="text-bb-text-muted" />
          <span className="flex-1">Sommaire</span>
          <span className="text-xs text-bb-text-muted tabular-nums">{count} entrées</span>
        </Button>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" title="Sommaire">
          <nav aria-label="Sommaire" className="max-h-[70dvh] overflow-y-auto pb-4 text-sm">
            <ol className="flex flex-col">
              {items.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} onClick={close} className="flex min-h-11 items-center font-semibold text-bb-text no-underline">{item.label}</a>
                  {item.children && item.children.length > 0 && (
                    <ol className="mb-1 flex flex-col border-l border-bb-border pl-3">
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <a href={`#${child.id}`} onClick={close} className="flex min-h-11 items-center text-bb-text no-underline">{child.label}</a>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
