/**
 * Sommaire d'une page : ses parties et, sous « Texte officiel », les intertitres du livre (Repoussé, Poussées à la
 * chaîne…). Sur ordinateur, une colonne collée à droite ; sur téléphone, la barre `MobileTocBar`.
 * Absent d'une page courte : `shouldShowToc` en décide.
 */
export type TocItem = { id: string; label: string; children?: { id: string; label: string }[] };

/** Un sommaire n'a de sens que sur une page longue : au moins trois intertitres, ou quatre parties. */
export function shouldShowToc(items: TocItem[]): boolean {
  const headings = items.reduce((total, item) => total + (item.children?.length ?? 0), 0);
  return headings >= 3 || items.length >= 4;
}

function TocList({ items }: { items: TocItem[] }) {
  return (
    <ol className="flex flex-col">
      {items.map((item) => (
        <li key={item.id}>
          <a href={`#${item.id}`} className="flex min-h-10 items-center text-bb-text no-underline hover:text-bb-accent-text">{item.label}</a>
          {item.children && item.children.length > 0 && (
            <ol className="mb-1 flex flex-col border-l border-bb-border pl-3">
              {item.children.map((child) => (
                <li key={child.id}>
                  <a href={`#${child.id}`} className="flex min-h-9 items-center text-bb-text-muted no-underline hover:text-bb-accent-text">{child.label}</a>
                </li>
              ))}
            </ol>
          )}
        </li>
      ))}
    </ol>
  );
}

/** Sommaire de la colonne de droite, sur ordinateur. */
export function SideToc({ items }: { items: TocItem[] }) {
  return (
    <nav aria-labelledby="toc-title" className="text-sm max-lg:hidden lg:sticky lg:top-20">
      <h2 id="toc-title" className="mb-1 border-b border-bb-border pb-1 font-bb-heading text-xs text-bb-text-muted">Sommaire</h2>
      <TocList items={items} />
    </nav>
  );
}
