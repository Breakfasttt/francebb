import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

/**
 * En-têtes de sécurité du wiki, sur le modèle du hub : le navigateur ne charge que les ressources du wiki, plus les
 * images en https et les lecteurs YouTube et Twitch que le BBCode peut insérer dans les notes des membres.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src https://www.youtube-nocookie.com https://player.twitch.tv https://clips.twitch.tv",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Pas de cache de compilation sur le disque en développement : un arrêt brutal (taskkill, plantage) l'a corrompu
    // le 10/12/2026, et Next a relancé ses processus en boucle jusqu'à saturer la mémoire du poste.
    turbopackFileSystemCacheForDev: false,
    // 2 processus de travail au plus : même en cas de problème, pas de dizaines de processus Node
    cpus: 2,
    // Photos envoyées depuis l'éditeur : 4,5 mégaoctets, la limite de Vercel (image bornée à 4 Mo, @bbfrance/image-upload)
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  // Paquets du monorepo consommés en sources TypeScript (pas d'étape de build), comme sur le site
  transpilePackages: ["@bbfrance/ui", "@bbfrance/app-shell", "@bbfrance/bbcode", "@bbfrance/bbscheme-player", "@bbfrance/hub-client", "@bbfrance/search", "@bbfrance/image-upload", "@bbfrance/wiki-preview"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
