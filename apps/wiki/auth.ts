/**
 * Connexion au wiki (carte 229) : uniquement par le hub FranceBB (passeport Blood Bowl), avec le fournisseur commun
 * de @bbfrance/hub-client. Session en cookie chiffré (JWT) : le wiki ne garde aucune session en base.
 * À la connexion, le membre du wiki est créé ou mis à jour (`WikiMember`, rattaché par l'identifiant du hub).
 * Le rôle et le bannissement ne sont jamais lus dans le cookie : getWikiMember() (lib/session.ts) les relit en base.
 *
 * En développement seulement (jamais en production), WIKI_DEV_LOGIN=1 ajoute une connexion par pseudo, pour essayer
 * le wiki sans lancer le hub.
 */
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { hubProvider, isHubProfileAccepted } from "@bbfrance/hub-client";
import { prisma } from "@/lib/prisma";
import { bootstrapAdminSubs } from "@/lib/wikiRoles";

const hubConfigured = !!process.env.HUB_ISSUER;
const devLogin = process.env.NODE_ENV !== "production" && process.env.WIKI_DEV_LOGIN === "1";

/** Crée ou met à jour le membre du wiki ; renvoie son identifiant, ou null s'il est banni. */
async function upsertMember(hubSub: string, name: string, image: string | null): Promise<string | null> {
  const isBootstrapAdmin = bootstrapAdminSubs(process.env.WIKI_ADMIN_SUBS).has(hubSub);
  const member = await prisma.wikiMember.upsert({
    where: { hubSub },
    create: { hubSub, name, image, role: isBootstrapAdmin ? "ADMIN" : "CONTRIBUTOR" },
    update: { name, image, ...(isBootstrapAdmin ? { role: "ADMIN" as const } : {}) },
    select: { id: true, isBanned: true },
  });
  return member.isBanned ? null : member.id;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/connexion" },
  providers: [
    ...(hubConfigured
      ? [hubProvider({ issuer: process.env.HUB_ISSUER, clientId: process.env.HUB_CLIENT_ID, clientSecret: process.env.HUB_CLIENT_SECRET })]
      : []),
    ...(devLogin
      ? [
          Credentials({
            id: "dev",
            name: "Développement",
            credentials: { name: { label: "Pseudo", type: "text" } },
            authorize: async (credentials) => {
              const name = String(credentials?.name ?? "").trim().slice(0, 40);
              if (!name) return null;
              return { id: `dev:${name.toLowerCase()}`, name };
            },
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      return isHubProfileAccepted(account?.provider, profile ?? undefined);
    },
    async jwt({ token, account, profile, user }) {
      if (account?.provider === "hub" && profile?.sub) {
        const memberId = await upsertMember(profile.sub, String(profile.name ?? profile.preferred_username ?? "Coach"), typeof profile.picture === "string" ? profile.picture : null);
        if (!memberId) return null;
        token.memberId = memberId;
        if (account.id_token) token.hubIdToken = account.id_token;
      } else if (account?.provider === "dev" && user?.id) {
        const memberId = await upsertMember(user.id, user.name ?? "Coach", null);
        if (!memberId) return null;
        token.memberId = memberId;
      }
      return token;
    },
    async session({ session, token }) {
      if (typeof token.memberId === "string") session.memberId = token.memberId;
      return session;
    },
  },
});

declare module "next-auth" {
  interface Session {
    memberId?: string;
  }
}

export const authProviders = { hub: hubConfigured, dev: devLogin };
