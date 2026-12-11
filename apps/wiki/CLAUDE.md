# apps/wiki — le wiki des règles

Les règles générales sont dans `.claude/CLAUDE.md`, `README.md` et `ARCHITECTURE.md` (racine). Ce qui est propre au wiki :

- **Texte officiel mot pour mot** (décision du responsable, 10/12/2026) : on ne reformule jamais une règle de Games Workshop, de la FAQ ou de la NAF. Un mot illisible s'écrit `[?]`. Chaque texte officiel garde sa source (`sourceKind`, `sourceRef`). Le réglage `gwContentHidden` doit continuer de masquer tout le texte GW d'un coup.
- **Rien d'un autre service n'est recopié** : ce qui sert aussi au site va dans `packages/` (ARCHITECTURE, « Pas de copie entre services »). Le wiki n'importe jamais le code du site ni du hub.
- **Droits** : toute action serveur commence par `getWikiMember()` (`lib/session.ts`) et vérifie avec `lib/wikiRoles.ts`. Les rôles sont propres au wiki (le hub n'en transmet aucun). Depuis la carte 230 (ADR-0010), toute personne connectée et non bannie publie directement et peut revenir à une version précédente ; limite de modifications par heure (`MAX_EDITS_PER_HOUR`) ; bannissement, masquage d'une page et du contenu de Games Workshop réservés aux admins.
- **Rubriques** : leurs réglages (nom, groupe et place sur l'accueil, image, introduction, sous-groupes) sont dans une page `SECTION` par rubrique (`rubrique-<rubrique>`, `lib/sections.ts`, `getSectionSettings`) ; les valeurs de `lib/entryTypes.ts`, `lib/sectionGroups.ts` et `lib/sectionImages.ts` ne servent que par défaut.
- **Rien n'est supprimé** : une version reste dans l'historique (revenir en arrière crée une nouvelle version), une page se masque. L'import (`scripts/import-content.ts`) n'écrase jamais une version écrite par un membre.
- **Base** : schéma dans `prisma/schema.prisma`, migrations écrites avec `prisma migrate diff` puis `migrate deploy` (skill `database-ops`). La colonne `searchVector` est générée par Postgres : la garder dans le schéma (`Unsupported("tsvector")`) pour que les migrations ne la retirent pas.
- **Tests unitaires** : les fichiers de `lib/` testés n'importent rien du projet (ou seulement d'autres fichiers testables), voir `tests/unit/`.
