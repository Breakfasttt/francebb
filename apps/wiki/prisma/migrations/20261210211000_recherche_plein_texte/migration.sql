-- Carte 229 : recherche plein texte du wiki, en français et sans tenir compte des accents.
-- Même configuration que le forum du site (apps/site/prisma/migrations/20261105150000_recherche_plein_texte),
-- écrite à la main : Prisma ne sait pas écrire une colonne générée ni une configuration de recherche.

CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TEXT SEARCH CONFIGURATION french_unaccent (COPY = french);
ALTER TEXT SEARCH CONFIGURATION french_unaccent
  ALTER MAPPING FOR hword, hword_part, word WITH unaccent, french_stem;

-- Une version est cherchée dans son titre (poids A, le plus fort), son texte officiel et sa traduction (B), puis les
-- notes des membres (C). Les balises BBCode sont remplacées par une espace. Seules les versions courantes des pages
-- sont proposées par la recherche (lib/search.ts).
ALTER TABLE "Revision" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('french_unaccent'::regconfig, "title"), 'A') ||
    setweight(to_tsvector('french_unaccent'::regconfig, regexp_replace("officialText" || ' ' || "translation", '\[[^\]]*\]', ' ', 'g')), 'B') ||
    setweight(to_tsvector('french_unaccent'::regconfig, regexp_replace("body", '\[[^\]]*\]', ' ', 'g')), 'C')
  ) STORED;

CREATE INDEX "Revision_searchVector_idx" ON "Revision" USING GIN ("searchVector");
