"use client";
/**
 * Bouton de l'historique : revenir à une version précédente d'une page (« Annuler cette modification » pour la
 * version affichée, qui revient à celle d'avant ; « Revenir à cette version » pour une plus ancienne). Une
 * confirmation explique que rien n'est effacé : une nouvelle version est créée, elle-même annulable.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, ConfirmDialog, toast } from "@bbfrance/ui";
import { restoreRevision } from "@/app/actions";

export default function RestoreButton({ revisionId, label, title }: { revisionId: string; label: string; title: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const confirm = () =>
    startTransition(async () => {
      const result = await restoreRevision(revisionId);
      if (!result.success) {
        toast.error(result.error, { duration: 7000 });
        return;
      }
      setOpen(false);
      toast.success("C'est fait : la page est revenue à cette version.");
      router.push(result.data?.path ?? "/");
      router.refresh();
    });
  return (
    <>
      <Button type="button" variant="secondary" size="tap" onClick={() => setOpen(true)}>{label}</Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        message="La page reprend le contenu de cette version, publié tout de suite. Rien n'est effacé : l'historique garde toutes les versions, et ce retour peut lui-même être annulé."
        confirmLabel={label}
        pending={pending}
        onConfirm={confirm}
      />
    </>
  );
}
