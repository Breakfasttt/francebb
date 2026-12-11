"use client";
/**
 * Champ « Image » d'une fiche (carte 229) : le membre choisit un fichier, qui part chez ImgBB par l'action serveur du
 * wiki (rien n'est hébergé par le wiki) ; l'adresse obtenue est gardée dans un champ caché. Aperçu et retrait possibles.
 */
import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { Button, toast } from "@bbfrance/ui";
import { sendImageFile } from "@bbfrance/image-upload";
import { uploadWikiImage } from "@/app/imageUploadActions";

export default function ImageFieldInput({ id, name, defaultValue }: { id: string; name: string; defaultValue: string }) {
  const [url, setUrl] = useState(defaultValue);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setSending(true);
    const result = await sendImageFile(file, uploadWikiImage);
    setSending(false);
    if (fileRef.current) fileRef.current.value = "";
    if (result.success && result.url) setUrl(result.url);
    else toast.error(result.error ?? "Envoi de l'image impossible.");
  };

  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name={name} value={url} />
      <input ref={fileRef} id={id} type="file" accept="image/png,image/jpeg,image/gif,image/webp" className="sr-only" onChange={(event) => onFile(event.target.files?.[0])} />
      {url && (
        // eslint-disable-next-line @next/next/no-img-element -- image ImgBB, le wiki n'héberge rien
        <img src={url} alt="Image de la fiche" className="max-h-40 w-auto self-start rounded-bb-sm border border-bb-border object-contain" />
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="tap" disabled={sending} onClick={() => fileRef.current?.click()}>
          {sending ? <Loader2 size={18} aria-hidden="true" className="animate-spin" /> : <ImagePlus size={18} aria-hidden="true" />}
          {sending ? "Envoi…" : url ? "Changer l'image" : "Envoyer une image"}
        </Button>
        {url && !sending && (
          <Button type="button" variant="quiet" size="tap" onClick={() => setUrl("")}>
            <Trash2 size={18} aria-hidden="true" />
            Retirer
          </Button>
        )}
      </div>
    </div>
  );
}
