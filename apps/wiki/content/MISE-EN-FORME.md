# Mise en forme des fiches du wiki (carte 231)

Règle d'or : **on ne change aucun mot**, sauf pour corriger une faute de frappe (du livre ou de la saisie) : jamais de reformulation. On ajoute ou on déplace seulement des balises BBCode et des retours à la ligne. `python -I scripts/check-same-text.py` le vérifie (balises et blancs retirés, chaque caractère doit être identique à la version de git) : à lancer après chaque lot.

## Les balises, et quand s'en servir

| Besoin | Balise | Remarque |
|---|---|---|
| Intertitre du livre | `[b]TITRE EN CAPITALES[/b]` seul sur sa ligne | Devient un titre avec repère et entre au sommaire. Ne pas mettre de lien dedans. |
| Énumération | `[list]` (puces) ou `[list=1]` (numéros), un `[*]` par élément | Si l'élément commence par un mot-clé suivi de « : », le mettre en gras : `[*][b]DÉS :[/b] …` |
| Tableau de résultats (D6, 2D6, D8…) | `[table][tr][th]…[/th][/tr][tr][td]…[/td][/tr][/table]` | Seulement avec les mots du livre : pas d'en-tête inventé (« Résultat », « Effet ») s'il n'est pas dans le texte. |
| Exemple du livre (« Par exemple : … ») | `[box][b]Par exemple :[/b] …[/box]` | L'encadré distingue l'exemple de la règle ; pas besoin d'italique en plus. |
| Résumé d'une fiche (ligues, règles spéciales, relances, apothicaire) | `[box]…[/box]` | Les lignes restent telles quelles. |
| Question-réponse (FAQ, NAF) | `[b]Q :[/b] …` puis `[box][b]R :[/b] …[/box]` | Dans le texte d'origine et dans la traduction. |
| Long paragraphe | Couper en paragraphes (ligne vide) aux changements d'idée | Couper entre deux phrases, jamais au milieu. |
| Séparer deux grandes parties | `[hr]` | Avec parcimonie. |
| Texte d'ambiance d'ouverture | rien : un premier paragraphe long tout en gras est affiché en italique, et replié sur téléphone | |

Interdits : `[color]`, `[size]`, `[center]` (le rendu doit rester lisible dans les cinq thèmes et aligné à gauche) ; tout mot ajouté (titre de colonne, « Note : », « Remarque », numérotation écrite à la main) ; le texte des balises `[faq]`, `[errata]`, `[anchor]`, `[goto]` existantes ne bouge pas.

## Les liens

1. `python -I scripts/link-terms.py` (à blanc) puis, sur de nouvelles fiches seulement, `--ecrire --fiches=a,b` pose automatiquement les liens (toutes les fiches existantes ont été relues à la main : relancer l'écriture sur tout remettrait des liens retirés exprès, comme « Blocage » quand le texte parle de l'action) : compétences, traits, règles spéciales, Coups de Pouce, Star Players, équipes, ligues, termes de jeu vers l'intertitre qui les définit (`[wiki=principes-generaux#t-le-turnover]Turnover[/wiki]`), et « page 68 » vers le chapitre du livre qui couvre cette page.
2. À la relecture, ajouter à la main ce que le script ne peut pas deviner : `[wiki=adresse]mot[/wiki]` vers une fiche, `[wiki=adresse#t-intertitre]mot[/wiki]` vers un intertitre (repère = `t-` + intertitre en minuscules sans accents, mots séparés par des tirets), `[goto=t-intertitre]mot[/goto]` vers un intertitre de la même fiche.
3. Un lien par page cible et par fiche, à la première mention ; jamais dans un intertitre ; jamais vers la fiche elle-même.

## Contrôles

- `python -I scripts/check-same-text.py` : aucun caractère changé depuis git (une faute corrigée y apparaît, à vérifier mot par mot).
- `python -I scripts/check-links.py` : chaque lien mène à une fiche, un intertitre ou un repère qui existe.
- `scripts/check-content.ts` : en-têtes et champs des fiches.
