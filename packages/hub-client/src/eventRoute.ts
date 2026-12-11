/**
 * Réception d'un événement signé du hub (profil modifié, bannissement, suppression : cartes 122 et 124), commune à
 * toutes les applications clientes. La route POST /api/hub/events de l'application appelle `receiveHubEvent` avec
 * son propre traitement.
 * - Le message est accepté seulement s'il est signé avec le secret (HUB_EVENTS_SECRET), récent et pas déjà reçu.
 * - Une réponse 200 vaut accusé de réception ; une erreur fait renvoyer le message plus tard par le hub.
 * - Le traitement est rejoué jusqu'à 3 fois sur une erreur passagère de la base : il doit écrire l'état reçu, pour que
 *   le rejouer ne change rien.
 */
import { markHubEventHandled, verifyHubEvent, type HubEvent } from "./verifyHubEvent";

/** Erreurs passagères de la base (connexion coupée, requête mêlée à une autre) : le traitement est rejoué. */
const TRANSIENT_DB_ERROR = /bind message supplies|prepared statement|Server has closed|Connection terminated|ECONNRESET|ConnectionClosed/;
const ATTEMPTS = 3;

async function handleWithRetry(event: HubEvent, handler: (event: HubEvent) => Promise<void>) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await handler(event);
    } catch (error) {
      const transient = error instanceof Error && TRANSIENT_DB_ERROR.test(`${error.message} ${String((error as { cause?: unknown }).cause ?? "")}`);
      if (!transient || attempt >= ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
    }
  }
}

export async function receiveHubEvent(request: Request, secret: string | undefined, handler: (event: HubEvent) => Promise<void>): Promise<Response> {
  if (!secret) return Response.json({ error: "Événements du hub non configurés" }, { status: 503 });

  const body = await request.text();
  const check = verifyHubEvent(secret, body, request.headers);
  // Un message déjà traité reçoit quand même un accusé de réception, pour que le hub arrête de le renvoyer
  if (!check.ok) return Response.json({ error: check.reason }, { status: check.reason === "événement déjà reçu" ? 200 : 401 });

  try {
    await handleWithRetry(check.event, handler);
    markHubEventHandled(check.event.id);
    return Response.json({ received: check.event.id });
  } catch (error) {
    console.error(`Événement du hub ${check.event.type} non traité`, error);
    return Response.json({ error: "Traitement impossible" }, { status: 500 });
  }
}
