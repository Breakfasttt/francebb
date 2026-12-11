# Suivi de la saisie des règles (carte 229)

Source : `D:\blood bowl\rulesbook\bb2025_le_livre_de_regles_officiel_max_faq_26_05.pdf` (218 pages, images sans texte : chaque page est extraite par `scripts/pdf-pages.py`, puis lue). La page N du livre est la page N+2 du PDF. Le texte d'une fiche se remplit avec `scripts/set-official-text.py`.

Marques du livre (version à jour de la FAQ de mai 2026) : le **rose** signale un commentaire de conception de la FAQ, noté `[faq]…[/faq]` ; l'**italique** hors exemples signale un erratum, noté `[errata]…[/errata]`. Les exemples (« Par exemple : ») restent en `[i]…[/i]`. Un symbole du livre sans équivalent en texte (dé dessiné…) s'écrit `[?]`. Le texte est recopié **mot pour mot** ; un mot illisible s'écrit `[?]`. Chaque lot est relu par le responsable, avec le PDF à côté, avant l'import en base.

## État au 11/12/2026 (fin de matinée)

492 fiches, 327 avec texte officiel du livre, 0 problème au contrôle (`scripts/check-content.ts`).

| Rubrique | Fiches | Avec texte du livre | Pages du livre |
|---|---|---|---|
| Règles du jeu | 36 | 36 | 3, 22-117, 119-122, 141-142, 152-159, 193-194 |
| Compétences | 72 | 72 | 123-139 (catégories vérifiées avec le tableau p. 121) |
| Traits | 36 | 36 | 123-139 (astérisques vérifiés avec la liste p. 122) |
| Équipes | 31 | 31 | 158-189 |
| Joueurs (positionnels) | 163 | — | champs repris des fiches d'équipe du livre ; pas de texte propre |
| Star Players | 67 | 66 | 195-211 (Kria the Shatterer n'est pas dans le livre) |
| Prières à Nuffle, météo, coup d'envoi, blessures | 40 | 40 | 46, 48, 66-67, 143 |
| Coups de Pouce | 19 | 18 | 142-149 (Spécialiste des paris clandestins n'est pas dans le livre) |
| Règles spéciales d'équipe | 7 | 7 | 154-155 |
| Univers du Blood Bowl | 21 | 21 | 4-21, 139, 152-153, 157, 191, 215 et les 24 encadrés d'anecdotes |

**Rubrique « Univers du Blood Bowl »** (type `LORE`, migration `20261211110000_univers`, ajoutée le 11/12) : histoire du jeu, Majeurs, régions du monde, Panthéon et tableau d'honneur, statistiques de Jim Johnson, une page par ligue (10), anecdotes du livre (24 encadrés et 4 citations), publicités, kit de nouvelle saison. Tout le livre est maintenant saisi, sauf les cartes de Star Players (pages 196-211, déjà reprises dans les fiches) et l'index. Les 6 anciennes fiches « règles spéciales » qui portaient des noms de ligues, vides et sans source, sont remplacées par ces pages de ligue.

**Liens entre les pages** : après chaque saisie, `python -I scripts/link-terms.py --ecrire` relie la première mention de chaque compétence, trait, règle spéciale, Coup de Pouce, Star Player, équipe, ligue et action de jeu (sans changer un mot). Sur les pages, les champs (compétences d'un joueur, ligues et règles spéciales d'une équipe) sont aussi cliquables.

**Export pour l'IA du projet** : `python -I scripts/export-docs.py` réécrit `docs/regles/` (Markdown, un fichier par chapitre, par équipe et par rubrique) ; à relancer après chaque saisie. Il remplace l'ancien `docs/regles/lrb_s3.txt` (Saison 3).

**Coquilles du livre** : recopiées telles quelles et signalées dans les notes de la fiche.

## Reste à faire

- Relecture de chaque lot par le responsable, PDF à côté, avant l'import en base.
- Appliquer la migration `20261211110000_univers` sur la base locale (`migrate deploy`) avant l'import.
- FAQ Games Workshop (après le 26/05/2026) et recommandations NAF.
