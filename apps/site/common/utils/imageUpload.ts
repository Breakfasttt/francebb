/**
 * Envoi d'une image choisie par un membre, côté navigateur (carte 141) : vérification immédiate puis action serveur
 * `uploadImage` du site (`app/imageUploadActions.ts`). Logique commune dans @bbfrance/image-upload. Utilisé par tous
 * les boutons « Envoyer une image » (avatar, blason, éditeur BBCode, ressource).
 */
import { sendImageFile, type ImageUploadResult } from "@bbfrance/image-upload";
import { uploadImage } from "@/app/imageUploadActions";

/** Envoie le fichier et renvoie `{ success, url }` ou `{ success: false, error }` ; ne lève jamais d'erreur. */
export function uploadImageFile(file: File): Promise<ImageUploadResult> {
  return sendImageFile(file, uploadImage);
}
