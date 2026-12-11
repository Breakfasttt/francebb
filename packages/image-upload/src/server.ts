/**
 * Envoi d'une image vers le service d'hébergement d'images ImgBB, côté serveur (carte 141) : aucune application
 * FranceBB n'héberge elle-même d'image. Seul le serveur connaît la clé (variable `IMGBB_API_KEY`, jamais préfixée
 * `NEXT_PUBLIC_`). L'action serveur de chaque application vérifie d'abord que le membre est connecté et non banni,
 * puis appelle `uploadToImgbb`.
 *
 * Seule une vraie image est transmise : le format est reconnu à partir des premiers octets du fichier (sa
 * « signature »), pas seulement du type annoncé par le navigateur, et sa taille est bornée par IMAGE_UPLOAD_MAX_BYTES.
 *
 * Pour les tests de parcours, `E2E_FAKE_IMAGE_UPLOAD=1` renvoie une adresse factice sans appeler ImgBB, seulement en
 * développement (`next dev`), jamais en ligne.
 */
import { IMAGE_UPLOAD_MAX_BYTES, IMAGE_UPLOAD_MAX_LABEL } from "./limits";
import type { ImageUploadResult } from "./types";

const IMGBB_UPLOAD_URL = "https://api.imgbb.com/1/upload";

/** Reconnaît les formats acceptés (PNG, JPEG, GIF, WebP) d'après les premiers octets du fichier. */
export function detectImageFormat(bytes: Uint8Array): string | null {
  const startsWith = (signature: number[], offset = 0) => signature.every((value, index) => bytes[offset + index] === value);
  if (startsWith([0x89, 0x50, 0x4e, 0x47])) return "png";
  if (startsWith([0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith([0x47, 0x49, 0x46, 0x38])) return "gif"; // « GIF8 »
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "webp"; // « RIFF » … « WEBP »
  return null;
}

type ImgbbResponse = { success?: boolean; data?: { url?: unknown }; error?: { message?: string } };

/**
 * Envoie l'image reçue (champ `image` du formulaire) à ImgBB et renvoie son adresse. Ne lève jamais d'erreur :
 * un refus ou un échec revient dans `error`, à afficher dans une notification. À appeler seulement après avoir
 * vérifié le membre.
 */
export async function uploadToImgbb(formData: FormData, apiKey: string | undefined): Promise<ImageUploadResult> {
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return { success: false, error: "Aucune image reçue." };
  if (file.size > IMAGE_UPLOAD_MAX_BYTES) return { success: false, error: `L'image est trop lourde : ${IMAGE_UPLOAD_MAX_LABEL} au maximum.` };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = detectImageFormat(bytes);
  if (!format) return { success: false, error: "Ce fichier n'est pas une image acceptée (PNG, JPEG, GIF ou WebP)." };

  if (process.env.NODE_ENV === "development" && process.env.E2E_FAKE_IMAGE_UPLOAD === "1") {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_") || `image.${format}`;
    return { success: true, url: `https://i.ibb.co/e2e/${safeName}` };
  }

  if (!apiKey) {
    console.error("Envoi d'image impossible : la variable IMGBB_API_KEY n'est pas renseignée.");
    return { success: false, error: "L'envoi d'images n'est pas configuré. Préviens un administrateur." };
  }

  const body = new FormData();
  body.append("image", new Blob([bytes], { type: `image/${format}` }), `image.${format}`);
  try {
    const response = await fetch(`${IMGBB_UPLOAD_URL}?key=${encodeURIComponent(apiKey)}`, { method: "POST", body, signal: AbortSignal.timeout(30_000) });
    const data = (await response.json()) as ImgbbResponse;
    const url = data.data?.url;
    if (data.success && typeof url === "string" && url.startsWith("https://")) return { success: true, url };
    console.error("Envoi d'image refusé par ImgBB :", data.error?.message);
    return { success: false, error: "Le service d'hébergement d'images a refusé l'envoi. Réessaie plus tard." };
  } catch (error) {
    console.error("Envoi d'image vers ImgBB impossible :", error);
    return { success: false, error: "Le service d'hébergement d'images ne répond pas. Réessaie plus tard." };
  }
}
