"use server";
/**
 * Envoi d'une image vers ImgBB depuis l'éditeur du wiki : le wiki n'héberge aucune image. L'action vérifie que le
 * membre est connecté et non banni, puis passe le fichier à `uploadToImgbb` (@bbfrance/image-upload, commun au site).
 */
import { uploadToImgbb } from "@bbfrance/image-upload/server";
import type { ImageUploadResult } from "@bbfrance/image-upload";
import { getWikiMember } from "@/lib/session";
import { canPropose } from "@/lib/wikiRoles";

export async function uploadWikiImage(formData: FormData): Promise<ImageUploadResult> {
  if (!canPropose(await getWikiMember())) return { success: false, error: "Connecte-toi pour envoyer une image." };
  return uploadToImgbb(formData, process.env.IMGBB_API_KEY);
}
