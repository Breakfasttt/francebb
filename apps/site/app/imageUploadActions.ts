"use server";

/**
 * Envoi d'une image vers ImgBB par le serveur du site (carte 141) : l'action vérifie que le membre est connecté et
 * non banni, puis passe le fichier à `uploadToImgbb` (paquet @bbfrance/image-upload, commun au site et au wiki), qui
 * seul utilise la clé secrète IMGBB_API_KEY. Côté navigateur, on l'appelle par `uploadImageFile`
 * (`common/utils/imageUpload.ts`). Sert aux avatars, blasons, images des messages, articles et ressources.
 */
import { getActiveSession } from "@/lib/authGuard";
import { uploadToImgbb } from "@bbfrance/image-upload/server";
import type { ImageUploadResult } from "@bbfrance/image-upload";

export type { ImageUploadResult };

/** Envoie l'image reçue (champ `image` du formulaire) à ImgBB et renvoie son adresse, sans lever d'erreur. */
export async function uploadImage(formData: FormData): Promise<ImageUploadResult> {
  const session = await getActiveSession();
  if (!session?.user?.id) return { success: false, error: "Tu dois être connecté pour envoyer une image." };
  return uploadToImgbb(formData, process.env.IMGBB_API_KEY);
}
