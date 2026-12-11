/**
 * Connexion au wiki : par le passeport Blood Bowl (hub FranceBB). En développement, avec WIKI_DEV_LOGIN=1, un pseudo
 * suffit (jamais en production, voir auth.ts).
 */
import { redirect } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { Button, Field, Input } from "@bbfrance/ui";
import { authProviders, signIn } from "@/auth";
import { getWikiMember } from "@/lib/session";

type Props = { searchParams: Promise<{ callbackUrl?: string }> };

/** Adresse de retour : seulement une adresse du wiki (jamais un autre site). */
function safeCallback(value: string | undefined): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export default async function LoginPage({ searchParams }: Props) {
  const callbackUrl = safeCallback((await searchParams).callbackUrl);
  if (await getWikiMember()) redirect(callbackUrl);

  async function hubLogin() {
    "use server";
    await signIn("hub", { redirectTo: callbackUrl });
  }
  async function devLogin(form: FormData) {
    "use server";
    await signIn("dev", { name: String(form.get("name") ?? ""), redirectTo: callbackUrl });
  }

  return (
    <SiteLayout header={<PageHeader title="Connexion" subtitle="Connecte-toi avec ton compte FranceBB pour proposer des modifications." backHref="/" className="px-0 lg:px-0 xl:px-0" />}>
      <div className="flex max-w-md flex-col gap-6">
        {authProviders.hub ? (
          <form action={hubLogin}>
            <Button type="submit" variant="primary" size="tap" className="w-full">Se connecter avec FranceBB</Button>
          </form>
        ) : (
          <p className="text-bb-text-muted">La connexion par FranceBB n&apos;est pas encore réglée sur ce wiki.</p>
        )}
        {authProviders.dev && (
          <form action={devLogin} className="flex flex-col gap-3 border-t border-bb-border pt-4">
            <Field label="Pseudo (développement seulement)" htmlFor="dev-name">
              <Input id="dev-name" name="name" required maxLength={40} />
            </Field>
            <Button type="submit" variant="secondary" size="tap">Entrer</Button>
          </form>
        )}
      </div>
    </SiteLayout>
  );
}
