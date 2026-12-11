"use client";
/** Boutons de relecture (valider, refuser avec un motif) et de retrait d'une proposition par son auteur. */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Textarea, toast } from "@bbfrance/ui";
import { reviewRevision, withdrawRevision } from "@/app/actions";

export default function ReviewActions({ revisionId, canReview, canWithdraw }: { revisionId: string; canReview: boolean; canWithdraw: boolean }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  const review = (decision: "approve" | "reject") =>
    startTransition(async () => {
      const result = await reviewRevision(revisionId, decision, note);
      if (!result.success) return void toast.error(result.error, { duration: 7000 });
      toast.success(decision === "approve" ? "Proposition validée et publiée." : "Proposition refusée.");
      router.push(decision === "approve" && result.data ? result.data.path : "/relecture");
    });

  const withdraw = () =>
    startTransition(async () => {
      const result = await withdrawRevision(revisionId);
      if (!result.success) return void toast.error(result.error, { duration: 7000 });
      toast.success("Proposition retirée.");
      router.push("/relecture");
    });

  return (
    <div className="flex flex-col gap-3">
      {canReview && (
        <>
          <Field label="Message à l'auteur" htmlFor="review-note" hint="Obligatoire pour un refus.">
            <Textarea id="review-note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Button type="button" variant="primary" size="tap" disabled={pending} onClick={() => review("approve")}>Valider et publier</Button>
          <Button type="button" variant="secondary" size="tap" disabled={pending} onClick={() => review("reject")}>Refuser</Button>
        </>
      )}
      {canWithdraw && (
        <Button type="button" variant="quiet" size="tap" disabled={pending} onClick={withdraw}>Retirer ma proposition</Button>
      )}
    </div>
  );
}
