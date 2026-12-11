/**
 * @bbfrance/search — outils communs de la recherche plein texte Postgres (configuration `french_unaccent`) :
 * réglages et découpage des extraits surlignés. Utilisé par le forum du site et par le wiki des règles.
 *
 * Chaque base qui cherche du texte crée la même configuration dans une migration écrite à la main (une migration ne
 * peut pas importer de code) : extension `unaccent`, configuration `french_unaccent`, colonne générée `searchVector`
 * et son index GIN. Modèle : apps/site/prisma/migrations/20261105150000_recherche_plein_texte/migration.sql.
 */
export * from "./snippet";
