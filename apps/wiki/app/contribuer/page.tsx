/** Aide pour contribuer : comment proposer une modification, les règles de saisie, la relecture. */
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import WikiAside from "../components/WikiAside";

export const metadata: Metadata = { title: "Contribuer" };

export default function ContributePage() {
  return (
    <SiteLayout header={<PageHeader title="Contribuer" subtitle="Le wiki est écrit par la communauté, et chaque modification est relue." backHref="/" className="px-0 lg:px-0 xl:px-0" />} aside={<WikiAside />}>
      <article className="flex max-w-3xl flex-col gap-5 text-bb-text">
        <section className="flex flex-col gap-2">
          <h2 className="border-b border-bb-border pb-1 font-bb-heading text-lg">Proposer une modification</h2>
          <p>Connecte-toi avec ton compte FranceBB, ouvre une page et choisis « Proposer une modification », ou le lien « Modifier » d&apos;une section. Ta proposition est publiée dès qu&apos;un relecteur l&apos;a validée ; tu suis son état dans « Propositions en attente ».</p>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="border-b border-bb-border pb-1 font-bb-heading text-lg">Le texte officiel, mot pour mot</h2>
          <ul className="list-disc pl-5">
            <li>Recopie le texte du livre, de la FAQ ou de la NAF exactement, sans le reformuler : en Blood Bowl, chaque mot compte.</li>
            <li>Indique la source : la page du livre, la date de la FAQ ou l&apos;adresse de la recommandation NAF.</li>
            <li>Un mot illisible s&apos;écrit [?] : ne le devine pas.</li>
            <li>Ce qui vient de la FAQ de Games Workshop se signale : [faq]…[/faq] pour un commentaire de conception (en rose dans le livre), [errata]…[/errata] pour une règle corrigée (en italique dans le livre). Le passage est surligné et suivi de la mention « FAQ » ou « Errata ».</li>
            <li>Un texte en anglais garde sa version d&apos;origine ; la traduction va dans « Traduction non officielle », et c&apos;est elle qui s&apos;affiche en premier.</li>
            <li>Pour renvoyer à un autre endroit de la page (une note, un paragraphe, une section) : pose un repère avec [anchor=nom] et renvoie-y avec [goto=nom]texte[/goto]. Le nom s&apos;écrit en minuscules, chiffres et tirets. Les sections de la page ont déjà leur repère : [goto=precisions]…[/goto] mène aux précisions FAQ et NAF, [goto=historique-regles]…[/goto] à l&apos;historique.</li>
          </ul>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="border-b border-bb-border pb-1 font-bb-heading text-lg">Notes, conseils, historique</h2>
          <p>Les explications, exemples, schémas et conseils de jeu sont écrits avec tes mots. Pour renvoyer vers une autre page : [wiki=esquive]Esquive[/wiki]. Les images que tu ajoutes sont hébergées chez ImgBB, pas sur le wiki.</p>
        </section>
        <p><Link href="/hasard" className="underline underline-offset-4">Ouvrir une page au hasard</Link> pour commencer.</p>
      </article>
    </SiteLayout>
  );
}
