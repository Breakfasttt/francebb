/**
 * La « petite carte » d'une page du wiki des règles, comme l'aperçu d'un lien sur Wikipédia : titre et rubrique,
 * image, caractéristiques d'un joueur et quelques champs. Elle reprend la fiche de résumé des pages du wiki (mêmes
 * tailles et espacements que son mode compact). Une page sans carte montre seulement son titre et sa rubrique.
 * Le texte arrive en JSON et s'affiche comme du texte : aucun HTML venu du wiki n'est injecté.
 */
import { hasCard, type WikiPreview } from "./preview";

export function WikiPreviewCard({ preview, fallbackTitle, href, loading = false }: { preview: WikiPreview | null; fallbackTitle: string; href?: string; loading?: boolean }) {
  const title = preview?.title ?? fallbackTitle;
  const full = preview ? hasCard(preview) : false;
  return (
    <div className="flex flex-col text-sm">
      <div className="border-b border-bb-border bg-bb-surface-2 px-3 py-2 text-center">
        <p className="font-bb-heading text-bb-text">
          {href ? (
            <a href={href} className="text-bb-text no-underline hover:text-bb-accent-text hover:underline">{title}</a>
          ) : (
            title
          )}
        </p>
        <p className="text-xs text-bb-text-muted first-letter:uppercase">{preview?.kind || (loading ? "Chargement de l'aperçu…" : "Page du wiki des règles")}</p>
      </div>
      {preview && full && (
        <>
          {preview.image && (
            <figure className="border-b border-bb-border bg-bb-surface-2 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- image ImgBB, rien n'est hébergé par FranceBB */}
              <img
                src={preview.image}
                alt={preview.imageCaption ?? `Image : ${preview.title}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(event) => event.currentTarget.closest("figure")?.setAttribute("hidden", "")}
                className="mx-auto max-h-40 w-auto rounded-bb-sm object-contain"
              />
              {(preview.imageCaption || preview.imageCredit) && (
                <figcaption className="mt-2 text-center text-xs text-bb-text-muted">{[preview.imageCaption, preview.imageCredit].filter(Boolean).join(" · ")}</figcaption>
              )}
            </figure>
          )}
          <div className="flex flex-col gap-3 p-3">
            {preview.stats.length > 0 && (
              <table className="w-full table-fixed border-collapse text-center tabular-nums">
                <thead>
                  <tr>
                    {preview.stats.map((stat) => (
                      <th key={stat.label} scope="col" className="border-b border-bb-border pb-1 font-bb-heading text-sm text-bb-text-muted">{stat.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {preview.stats.map((stat) => (
                      <td key={stat.label} className="pt-1 font-bb-display text-xl text-bb-text">{stat.value}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            )}
            {preview.facts.length > 0 && (
              <dl className="grid grid-cols-[minmax(0,7.5rem)_1fr] gap-x-3 gap-y-1.5">
                {preview.facts.map((fact) => (
                  <div key={fact.label} className="contents">
                    <dt className="font-bb-heading text-xs text-bb-text-muted">{fact.label}</dt>
                    <dd className="text-bb-text">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {preview.excerpt && <p className="text-sm leading-relaxed text-bb-text">{preview.excerpt}</p>}
          </div>
        </>
      )}
    </div>
  );
}
