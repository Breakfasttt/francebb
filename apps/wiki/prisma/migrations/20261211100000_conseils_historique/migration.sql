-- Carte 229 : deux sections de plus par page, écrites par les membres : conseils de jeu et historique des règles.
ALTER TABLE "Revision" ADD COLUMN "tips" TEXT NOT NULL DEFAULT '',
ADD COLUMN "history" TEXT NOT NULL DEFAULT '';
