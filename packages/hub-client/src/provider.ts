/**
 * Connexion d'une application au hub FranceBB (passeport Blood Bowl, ADR 0003 et 0007) par OpenID Connect.
 * Toutes les applications clientes (site, wiki…) déclarent le même fournisseur Auth.js : l'identifiant `hub`, la
 * vérification PKCE et state, les portées demandées. Chaque application garde ses propres réglages
 * (HUB_CLIENT_ID, HUB_CLIENT_SECRET) : un client par application, enregistré dans le hub par
 * apps/hub/scripts/register-client.mjs.
 */

/** Portées de base : identité, profil, email, jeton de rafraîchissement, profil du passeport. */
export const HUB_BASE_SCOPES = ["openid", "profile", "email", "offline_access", "bbfrance:profile"];

export interface HubProviderOptions {
  issuer: string | undefined;
  clientId: string | undefined;
  clientSecret: string | undefined;
  /** Portées en plus des portées de base (ex. `bbfrance:profile:write` pour le site). */
  extraScopes?: string[];
  /** Rattacher un compte hub à un membre local qui a le même email (l'email du hub est toujours vérifié). */
  allowEmailLinking?: boolean;
}

/** Fournisseur OIDC « hub » pour Auth.js. */
export function hubProvider({ issuer, clientId, clientSecret, extraScopes = [], allowEmailLinking = false }: HubProviderOptions) {
  return {
    id: "hub",
    name: "Compte FranceBB",
    type: "oidc" as const,
    issuer,
    clientId,
    clientSecret,
    checks: ["pkce", "state"] as ("pkce" | "state")[],
    allowDangerousEmailAccountLinking: allowEmailLinking,
    authorization: { params: { scope: [...HUB_BASE_SCOPES, ...extraScopes].join(" ") } },
  };
}

/**
 * Le hub n'envoie que des emails vérifiés : une connexion dont l'email n'est pas vérifié est refusée
 * (à appeler dans le rappel `signIn` d'Auth.js).
 */
export function isHubProfileAccepted(provider: string | undefined, profile: { email_verified?: unknown } | undefined): boolean {
  return provider !== "hub" || profile?.email_verified === true;
}
