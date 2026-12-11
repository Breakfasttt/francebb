---
name: blood-bowl-rules
description: Où trouver les règles du jeu Blood Bowl (livre 2025 en Markdown dans docs/regles/) et les sources de la communauté française. À lire avant d'écrire une logique de jeu (rosters, calculs de points, probabilités) ou un texte sur les règles.
---

# Règles du jeu Blood Bowl

## Source locale, à consulter en premier

Le livre de règles officiel **2025** (à jour de la FAQ de mai 2026) est dans le dépôt, en Markdown : `docs/regles/` (sommaire dans `docs/regles/README.md`). Le texte est recopié mot pour mot dans le wiki des règles (`apps/wiki/content/`), puis exporté par `apps/wiki/scripts/export-docs.py`.

| Besoin | Fichier |
|---|---|
| Déroulement d'un match, actions, blocage, passe, blessures, ligue, jeu égal | `docs/regles/regles/<chapitre>.md` |
| Une compétence ou un trait | `docs/regles/competences.md`, `docs/regles/traits.md` (catégories : `regles/competences-<catégorie>.md`) |
| Une équipe et ses joueurs (caractéristiques, coût, accès) | `docs/regles/equipes/<équipe>.md` |
| Star Players, Coups de Pouce, règles spéciales, prières, météo, coup d'envoi, blessures | `docs/regles/<rubrique>.md` |
| Histoire, ligues, anecdotes | `docs/regles/univers.md` |

Chercher avec Grep (les termes de jeu ont une majuscule : « Esquive », « Turnover »). `*[FAQ]*` et `*[Errata]*` marquent les ajouts de la FAQ ; les « Notes du wiki » ne sont pas du texte officiel. Ces fichiers ne se modifient pas à la main : corriger le wiki, puis relancer le script.

## Sources en ligne

1. **NAF** (`thenaf.net`) : association internationale, classement mondial, règles officielles et variantes de tournoi.
2. **Team France BB** (`teamfrancebb.fr`, forum `teamfrancebb.1fr1.net`) : histoire et forum de la communauté française.
3. **Mordorbihan** (`mordorbihan.fr`) : guides et stratégies en français.
4. **Championnat de France** (règlement sur le forum Team France BB) : calcul des points du classement, implémenté dans `apps/site/common/utils/cdf.ts`.

## Consignes

1. Toujours chercher d'abord dans `docs/regles/`, puis sur le web (NAF ou Mordorbihan) si besoin.
2. Employer les termes officiels du jeu (Turnover, Esquive, Blocage…).
3. Vérifier les calculs de dés et de probabilités avec ces sources.
