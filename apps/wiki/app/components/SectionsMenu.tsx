"use client";
/**
 * Tiroir des rubriques sur téléphone (sous 1024 px) : le bouton « Rubriques » de la barre du haut ouvre, à gauche,
 * les rubriques en trois groupes avec leur nombre de pages, la rubrique ouverte marquée, puis les outils du wiki.
 * Sur ordinateur, le panneau gauche (`WikiAside`) joue ce rôle.
 */
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button, Sheet, SheetContent, cn } from "@bbfrance/ui";

export type MenuGroup = { label: string; items: { href: string; label: string; count?: number }[] };

export default function SectionsMenu({ groups }: { groups: MenuGroup[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = `/${pathname.split("/")[1] ?? ""}`;
  return (
    <>
      <Button type="button" variant="quiet" size="tap-icon" aria-label="Rubriques du wiki" className="text-bb-nav-text hover:bg-transparent hover:text-bb-nav-active lg:hidden" onClick={() => setOpen(true)}>
        <Menu size={22} aria-hidden="true" />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" title="Rubriques">
          <div className="flex flex-col gap-5 pb-6">
            {groups.map((group) => (
              <nav key={group.label} aria-label={group.label}>
                <h2 className="mb-1 font-bb-heading text-xs text-bb-text-muted">{group.label}</h2>
                <ul>
                  {group.items.map((item) => {
                    const active = item.href === current;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "flex min-h-11 items-center gap-3 border-l-[3px] px-3 text-bb-text no-underline",
                            active ? "border-bb-accent-text bg-bb-accent-soft font-semibold" : "border-transparent hover:text-bb-accent-text",
                          )}
                        >
                          <span className="flex-1">{item.label}</span>
                          {item.count !== undefined && <span className="text-sm text-bb-text-muted tabular-nums">{item.count}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
