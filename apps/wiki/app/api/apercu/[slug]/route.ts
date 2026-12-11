/**
 * Adresse publique de lecture de la petite carte d'une page (carte 229) : GET /api/apercu/<adresse> renvoie l'aperçu
 * en JSON (jamais de HTML), pour l'aperçu au survol d'un lien sur le wiki et sur le site FranceBB. Lecture seule, sans
 * session ; une page masquée ou inconnue répond 404. Seules les origines de WIKI_PREVIEW_ORIGINS peuvent la lire
 * depuis un navigateur. La réponse est gardée 5 minutes par le cache.
 */
import { NextResponse, type NextRequest } from "next/server";
import { WIKI_SLUG_PATTERN } from "@bbfrance/wiki-preview";
import { getPreviewEntry, isGwContentHidden } from "@/lib/entries";
import { allowedPreviewOrigin, buildPreview } from "@/lib/preview";

function corsHeaders(request: NextRequest): Record<string, string> {
  const origin = allowedPreviewOrigin(request.headers.get("origin"), process.env.WIKI_PREVIEW_ORIGINS);
  return origin ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET", Vary: "Origin" } : { Vary: "Origin" };
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const headers = corsHeaders(request);
  if (!WIKI_SLUG_PATTERN.test(slug)) return NextResponse.json({ error: "Adresse invalide." }, { status: 400, headers });
  const entry = await getPreviewEntry(slug);
  if (!entry) return NextResponse.json({ error: "Page introuvable." }, { status: 404, headers });
  return NextResponse.json(buildPreview(entry, await isGwContentHidden()), {
    headers: { ...headers, "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" },
  });
}

export function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}
