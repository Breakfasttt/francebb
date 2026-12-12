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

**Rubrique « Univers du Blood Bowl »** (type `LORE`, migration `20261211110000_univers`, ajoutée le 11/12) : histoire du jeu, Majeurs, régions du monde, Panthéon et tableau d'honneur, statistiques de Jim Johnson, une page par ligue (10), anecdotes du livre (24 encadrés et 4 citations), publicités, kit de nouvelle saison. Inventaire page par page et contrôle du wiki (12/12/2026) : `LIVRE-PAR-PAGE.md` ; les manques trouvés ont été ajoutés (page 1 et encadré page 2, publicités pages 41, 73 et 107, introductions pages 151 et 154, titre page 123, intertitre page 5, quatrième de couverture). Tout le livre est maintenant saisi, sauf les cartes de Star Players (pages 196-211, déjà reprises dans les fiches) et l'index. Les 6 anciennes fiches « règles spéciales » qui portaient des noms de ligues, vides et sans source, sont remplacées par ces pages de ligue.

**FAQ Games Workshop** : le livre intègre la FAQ de mai 2026 (texte rose `[faq]`, italique `[errata]`). La FAQ de novembre 2026 (« Blood Bowl Designer's Commentary November 2026 », publiée le 9 décembre 2026, en anglais seulement) est dans la rubrique FAQ : 64 fiches (20 errata, 44 questions-réponses), texte anglais d'origine mot pour mot, traduction non officielle, statut d'après les couleurs du PDF (magenta = nouveau : 10 errata ; bleu = réponse modifiée : 2), règles précisées en encadré. Créées par `scripts/faq-from-gw.py`. Errata nouveaux appliqués aux données : coût des Prières à Nuffle (25 000), Roule-mort (120 000), Bloqueur Kosto (G en Secondaire), Receveur Chevalier (Frappe-et-court, 90 000), Chevalier du Graal (F 4 et 100 000 ; la ligne « Change ST from 4 » du PDF est mal écrite, F 4 confirmée par le responsable le 11/12/2026). Les fiches touchées montrent le texte final : le passage du livre est remplacé par la traduction de l'errata, marquée `[errata=novembre 2026]` ou `[faq=novembre 2026]` (« traduction non officielle » à l'affichage) — Dans le Mille, Appuis Sûrs, Bras Musclé, Maladresse sur Passe, Capitaine, Projection et Bagarreur pendant un Blitz, coût des Prières à Nuffle. Capitaine : tout le deuxième paragraphe est remplacé, la relance gratuite sur un 6 au D6 disparaît (confirmé par le responsable) ; les recommandations NAF qui s'y rapportent portent une note. Leur section « Historique des règles » donne l'avant et l'après ; les fiches qui ont des passages de la FAQ de mai 2026 les listent (texte d'avant inconnu). Script : `scripts/faq-history.py` (relançable sans effet).

**Recommandations NAF** (rubrique NAF, 123 fiches) : page « NAF Recommendations and Clarifications for BB2025 », version du 9 décembre 2026 (Sevens : 26 septembre 2026). Une fiche par ligne des tableaux : texte anglais d'origine mot pour mot, traduction française non officielle, type (FAQ, Errata, Décision NAF, Changement), pages du livre, et lien vers les règles précisées, où elle s'affiche en encadré. Créées par `scripts/naf-from-site.py`.

**Spike! Journal 19 à 23** (contenu repris du site communautaire Blood Bowl Base, avec accord du responsable le 11/12/2026) : équipe des Gobelins de la Nuit (6 joueurs, traits Rage de Squig et Maîtrise des Squigs, mot-clé Squig), Star Player Da Red Gobbo's Squigmobile (Jeu Hors-concours ; nom anglais gardé, aucun nom de Star Player inventé), ligues à thème, Coups de Pouce (Pâtisseries Bretonniennes, Damoiselle Bretonnienne, Vase Canope), terrains et ballons, règles spéciales et achievements, règles complètes du Sevens (6 pages). Texte anglais d'origine (source « communauté »), traduction non officielle, une fiche par numéro dans Univers. Scripts : `scripts/spike-from-base.py` (garde les traductions). À vérifier avec les magazines.

**Liens entre les pages** : après chaque saisie, `python -I scripts/link-terms.py --ecrire` relie la première mention de chaque compétence, trait, règle spéciale, Coup de Pouce, Star Player, équipe, ligue et action de jeu (sans changer un mot). Sur les pages, les champs (compétences d'un joueur, ligues et règles spéciales d'une équipe) sont aussi cliquables.

**Export pour l'IA du projet** : `python -I scripts/export-docs.py` réécrit `docs/regles/` (Markdown, un fichier par chapitre, par équipe et par rubrique) ; à relancer après chaque saisie. Il remplace l'ancien `docs/regles/lrb_s3.txt` (Saison 3).

**Coquilles du livre** : recopiées telles quelles et signalées dans les notes de la fiche.

## Reste à faire

- Relecture de chaque lot par le responsable, PDF à côté, avant l'import en base.
- Appliquer la migration `20261211110000_univers` sur la base locale (`migrate deploy`) avant l'import.
- Recommandations NAF : à relancer quand la NAF met sa page à jour (`scripts/naf-from-site.py`, à partir des lignes de ses tableaux) ; vérifier que la traduction suit.
