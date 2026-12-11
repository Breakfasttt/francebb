/** Sommaire numéroté d'une page, affiché quand elle a au moins trois sections. */
export type TocItem = { id: string; label: string };

export default function TableOfContents({ items }: { items: TocItem[] }) {
  if (items.length < 3) return null;
  return (
    <nav aria-labelledby="toc-title" className="w-full max-w-xs rounded-bb-md border border-bb-border bg-bb-surface p-3 text-sm">
      <h2 id="toc-title" className="mb-1 font-bb-heading text-xs text-bb-text-muted">Sommaire</h2>
      <ol className="flex flex-col">
        {items.map((item, index) => (
          <li key={item.id}>
            <a href={`#${item.id}`} className="flex min-h-9 items-center gap-2 text-bb-text hover:text-bb-accent-text">
              <span className="w-4 text-bb-text-muted tabular-nums">{index + 1}</span>
              {item.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
