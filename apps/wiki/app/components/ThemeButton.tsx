"use client";
/**
 * Bouton « Changer de thème » de la barre du haut du wiki : il ouvre le sélecteur commun (`ThemePicker` de
 * @bbfrance/ui) dans un panneau. Le thème choisi vaut aussi pour le site et BBScheme (cookie commun).
 */
import { useState } from "react";
import { Palette } from "lucide-react";
import { Button, Sheet, SheetContent, ThemePicker } from "@bbfrance/ui";

export default function ThemeButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="quiet" size="tap-icon" aria-label="Changer de thème" className="text-bb-nav-text hover:bg-transparent hover:text-bb-nav-active" onClick={() => setOpen(true)}>
        <Palette size={20} aria-hidden="true" />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" title="Thème" description="Le thème choisi vaut pour tout FranceBB : site, wiki et schémas." className="lg:mx-auto lg:max-w-md">
          <div className="pb-4">
            <ThemePicker label="Thème" />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
