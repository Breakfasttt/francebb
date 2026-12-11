/** Fil d'Ariane : Règles › Rubrique › Page parente. La page ouverte n'y figure pas (c'est le titre juste dessous). */
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export default function Breadcrumb({ items }: { items: { label: string; href: string }[] }) {
  return (
    <nav aria-label="Fil d'Ariane" className="mx-auto w-full max-w-[1760px] px-3 pt-3 text-sm lg:px-6 xl:px-8">
      <ol className="flex flex-wrap items-center gap-1 text-bb-text-muted">
        {items.map((item, index) => (
          <li key={item.href} className="flex items-center gap-1">
            {index > 0 && <ChevronRight size={14} aria-hidden="true" />}
            <Link href={item.href} className="inline-flex min-h-8 items-center hover:text-bb-text">{item.label}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
