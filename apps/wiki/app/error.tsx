"use client";
/** Erreur inattendue dans une page du wiki : message en français, « Réessayer » et retour à l'accueil, dans le site. */
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@bbfrance/ui";

export default function WikiError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-3 py-10 lg:px-6">
      <h1 className="font-bb-display text-[1.75rem] text-bb-text">La page n&apos;a pas pu s&apos;afficher</h1>
      <p className="text-bb-text-muted">Un problème est survenu de notre côté. Réessaie dans un instant ; si ça continue, repars de l&apos;accueil.</p>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="button" variant="primary" size="tap" onClick={reset}>Réessayer</Button>
        <Link href="/" className="inline-flex min-h-11 items-center text-bb-text underline underline-offset-4">Accueil des règles</Link>
      </div>
    </div>
  );
}
