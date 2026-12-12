---
id: 232
title: Wiki : rubriques qui sont des pages, pages-renvois
app: wiki
---

# 232 — Wiki : rubriques qui sont des pages, pages-renvois

## Pourquoi

Demande du responsable (12/12/2026), à partir des tableaux des blessures : les tableaux de Blessure, de Blessure de Minus, d'Élimination et les résultats (Commotion, Amoché, Blessure Sérieuse, Séquelle, Mort) étaient éparpillés sur 8 pages, alors qu'ils se lisent ensemble (pages 66-67 du livre).

1. **Pages-renvois** : une page peut renvoyer vers un paragraphe d'une autre page. « Commotion » mène au paragraphe Commotion de la page des blessures ; son aperçu au survol montre ce paragraphe. Elle reste dans la recherche, pour qu'on puisse la retrouver et changer son renvoi.
2. **Une rubrique est une page** : elle a un texte modifiable comme une page, puis la liste des pages qui y sont rangées. Une page peut être rangée dans plusieurs rubriques ; une rubrique, étant une page, peut être rangée dans une autre rubrique.

## À faire

### Lot 1 — renvois et tableaux des blessures

- Champ commun « Renvoie vers » (`redirect`, `page#repère` ou `page`) dans `lib/entryFields.ts`, valable pour toutes les sortes de pages.
- `/fiche/<page>` et `/<rubrique>/<page>` suivent le renvoi ; `?renvoi=non` affiche la page elle-même, avec la mention « Cette page renvoie vers… » (pour la modifier ou voir son historique).
- Aperçu au survol (`/api/apercu/<page>`) : pour un renvoi vers un repère, le texte du paragraphe visé.
- Recherche : un renvoi reste dans les résultats, avec la page visée et un lien vers la page-renvoi elle-même.
- Contenu : le texte des pages 66-67 réuni dans la page de la rubrique Blessures, renommée « Tableau des Blessures & Éliminations » ; les 8 pages deviennent des renvois.

### Lot 2 — rubriques

Sans changer la structure de la base : l'appartenance à une rubrique est un champ de la page, donc versionnée avec elle (historique, retour en arrière).

- Champ commun « Rubriques » (`rubriques`, une rubrique par ligne, son titre ou son adresse).
- Une page est dans la rubrique de sa sorte (comme aujourd'hui, ce qui garde ses adresses) et dans chaque rubrique de ce champ.
- La page d'une rubrique (`SECTION`) montre son texte complet (texte officiel, notes…) comme une page, puis ses sous-rubriques, puis la liste de ses pages (tableau à colonnes si elles sont toutes de la même sorte).
- Une rubrique créée par un membre (`/nouvelle-page`, sorte « Rubrique ») vit à `/rubriques/<adresse>` et se range dans une autre rubrique par son champ « Rubriques ».
- En bas de chaque page : la ligne « Rubriques : … ».
- Import, export (`docs/regles/`), contrôle des fichiers (`check-content`) : les deux champs.

Fichiers : `apps/wiki/lib/entryFields.ts`, `lib/entries.ts`, `lib/entryTypes.ts`, `lib/preview.ts`, `lib/wikiText.ts`, `app/[section]/page.tsx`, `app/[section]/[slug]/page.tsx`, `app/fiche/[slug]/page.tsx`, `app/recherche/page.tsx`, `app/nouvelle-page/page.tsx`, `scripts/export-docs.py`, `content/`.

## Résultat

Fait le 12/12/2026, sans migration de base.

- **Renvois** : champ `redirect` (une adresse collée depuis le navigateur est ramenée à `page#repère`), suivi par `/fiche/<page>` et `/<rubrique>/<page>` (3 renvois à la suite au plus, pas de boucle). `?renvoi=non` montre la page-renvoi avec la mention de sa cible ; après une modification, on revient sur elle. L'aperçu au survol garde le titre et les champs de la page-renvoi (« Résultat du dé ») et montre le paragraphe visé ; la recherche affiche « renvoie vers … » et un lien « Ouvrir la page-renvoi ». `check-content` vérifie que la page et le repère visés existent.
- **Rubriques** : `components/RubricView.tsx` sert aux rubriques d'origine (`/blessures`) et à celles des membres (`/rubriques/<adresse>`) : texte de la rubrique avec son sommaire, sous-rubriques, liste (colonnes et filtres quand toutes les pages sont de la même sorte), ligne « Rubriques : … » en bas de chaque page et de chaque rubrique rangée dans une autre. `/rubriques` liste toutes les rubriques (lien « Toutes les rubriques » du panneau). Le formulaire d'une rubrique a maintenant tous les champs d'une page ; « Nouvelle rubrique » dans la création de page ; `?rubrique=<nom>` range d'avance une nouvelle page.
- **Blessures** : la rubrique s'appelle « Tableau des Blessures & Éliminations » ; sa page porte le texte des pages 66-67 dans l'ordre du livre (Tableau de Blessure, de Minus, d'Élimination, Rate le prochain match, Blessure persistante, Réduction de caractéristique, Mort). Les 8 anciennes pages renvoient vers leur paragraphe ; les liens du wiki vers elles sont gardés (ils passent par le renvoi et montrent le bon aperçu).
- **Export** (`docs/regles/`) : le texte d'une page de rubrique ouvre le fichier de la rubrique ; `[box]`, `[goto]` et les champs de réglage ne sortent plus bruts.
- Au passage : les tableaux BBCode ne coupent plus leurs colonnes lettre par lettre (`overflow-wrap` dans `packages/bbcode/src/bbcode.css`).

Limites connues : une rubrique créée par un membre n'apparaît pas sur l'accueil ni dans le panneau de gauche (elle se trouve par `/rubriques`, par sa rubrique parente et par la recherche) ; le nombre de pages d'une rubrique d'origine compte ses pages-renvois.

À essayer à la main (connecté, avec `AUTH_SECRET` réglé) : créer une rubrique, y ranger une page par son champ « Rubriques », ranger la rubrique dans une autre ; changer le renvoi d'une page depuis `?renvoi=non`.

Suite du 12/12/2026 (demande du responsable) :

- **Contribuer** devient une page du wiki : la rubrique `contribuer` (`content/rubriques/contribuer.txt`, `/contribuer` y mène), avec le tutoriel complet : modifier et créer une page, texte officiel, chaque balise avec son code et son rendu, renvois, rubriques, historique. Le sommaire d'une rubrique lit les intertitres de ses notes quand elle n'a pas de texte officiel.
- **Texte montré tel quel** (paquet `@bbfrance/bbcode`, donc aussi sur le site) : `[code]` n'interprète plus les balises qu'il contient, et la nouvelle balise `[noparse]…[/noparse]` fait de même dans une ligne. Les conversions du wiki (intertitres, marques de la FAQ, liens relevés) ne touchent pas ces passages.
- **Texte du wiki à 17 px** au lieu de 16 (`html { font-size: 106.25% }` dans `apps/wiki/app/globals.css`) ; le site ne change pas.
