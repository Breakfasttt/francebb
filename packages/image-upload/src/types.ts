/** Résultat d'un envoi d'image : en cas de succès, `url` est l'adresse publique de l'image hébergée chez ImgBB. */
export type ImageUploadResult = { success: boolean; url?: string; error?: string };
