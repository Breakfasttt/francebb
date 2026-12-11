/**
 * Envoi d'une image choisie par un membre, côté navigateur (carte 141) : vérifie tout de suite le type et la taille
 * du fichier, puis le transmet à l'action serveur de l'application (site ou wiki), qui l'héberge chez ImgBB avec la
 * clé secrète. Chaque application donne sa propre action, qui vérifie aussi que le membre est connecté.
 */
import { IMAGE_UPLOAD_MAX_BYTES, IMAGE_UPLOAD_MAX_LABEL } from "./limits";
import type { ImageUploadResult } from "./types";

/** Erreur lisible si le fichier n'est pas une image acceptable, sinon null. */
export function checkImageFile(file: { type: string; size: number }): string | null {
  if (!file.type.startsWith("image/")) return "Choisis un fichier image.";
  if (file.size > IMAGE_UPLOAD_MAX_BYTES) return `L'image est trop lourde : ${IMAGE_UPLOAD_MAX_LABEL} au maximum.`;
  return null;
}

/** Envoie le fichier par l'action serveur donnée ; renvoie `{ success, url }` ou `{ success: false, error }`, sans lever d'erreur. */
export async function sendImageFile(file: File, action: (formData: FormData) => Promise<ImageUploadResult>): Promise<ImageUploadResult> {
  const problem = checkImageFile(file);
  if (problem) return { success: false, error: problem };
  const formData = new FormData();
  formData.append("image", file);
  try {
    return await action(formData);
  } catch {
    return { success: false, error: "Erreur réseau lors de l'envoi de l'image." };
  }
}
