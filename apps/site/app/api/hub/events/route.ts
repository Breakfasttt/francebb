/**
 * POST /api/hub/events : le hub prévient le site (profil modifié, bannissement, suppression : cartes 122 et 124).
 * Vérification, accusé de réception et nouvelles tentatives : `receiveHubEvent` du paquet @bbfrance/hub-client.
 * Traitement propre au site : lib/hub/hubEvents.ts.
 */
import { receiveHubEvent } from "@bbfrance/hub-client";
import { handleHubEvent } from "@/lib/hub/hubEvents";

export async function POST(request: Request) {
  return receiveHubEvent(request, process.env.HUB_EVENTS_SECRET, handleHubEvent);
}
