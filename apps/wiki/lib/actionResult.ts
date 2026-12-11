/** Réponse d'une action serveur qui modifie des données (même règle que le site, ARCHITECTURE.md). */
export type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };
