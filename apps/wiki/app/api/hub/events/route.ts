/**
 * POST /api/hub/events : le hub prévient le wiki (profil modifié, bannissement, suppression).
 * Vérification et accusé de réception : receiveHubEvent (@bbfrance/hub-client) ; traitement : lib/hubEvents.ts.
 */
import { receiveHubEvent } from "@bbfrance/hub-client";
import { handleHubEvent } from "@/lib/hubEvents";

export async function POST(request: Request) {
  return receiveHubEvent(request, process.env.HUB_EVENTS_SECRET, handleHubEvent);
}
