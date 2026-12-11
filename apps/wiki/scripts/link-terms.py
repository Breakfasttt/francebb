"""
Liens entre les pages du wiki (carte 229) : dans le texte de chaque fiche, la première mention d'une compétence, d'un
trait, d'une règle spéciale, d'un Coup de Pouce, d'un Star Player, d'une équipe, d'une ligue ou d'une action de jeu
devient un lien [wiki=adresse]…[/wiki]. Les mots ne changent jamais : on ajoute seulement la balise autour.

  python -I scripts/link-terms.py            (à blanc : compte les liens qui seraient ajoutés, montre des exemples)
  python -I scripts/link-terms.py --ecrire   (écrit les fiches)

Règles :
- la recherche respecte les majuscules (le livre met une majuscule aux termes de jeu : « la Compétence Esquive ») ;
- le terme le plus long gagne (« Blocage Multiple » avant « Blocage », « Action de Blocage » avant « Blocage ») ;
- une compétence ou un trait précédé de « de », « d' » ou « du » n'est pas relié (« Jet d'Esquive », « Dés de Blocage ») ;
- rien n'est relié dans un titre en gras sur sa propre ligne, ni dans un lien existant, ni vers la fiche elle-même ;
- un seul lien par page cible et par fiche, la première fois qu'elle est citée.
Relancer le script ne change rien : les mentions déjà reliées comptent comme la première.
"""
import json
import re
import sys
from pathlib import Path

WRITE = "--ecrire" in sys.argv
CONTENT = Path("content")

# Dossiers dont les titres servent de termes, et sorte de terme (pour la règle « de / d' »).
TERM_FOLDERS = {"competences": "skill", "traits": "skill", "regles-speciales": "rule", "coups-de-pouce": "rule",
                "star-players": "name", "equipes": "name"}
# Termes de règles écrits à la main : terme du livre -> adresse.
RULE_TERMS = {
    "Action de Mouvement": "actions-de-mouvement", "Actions de Mouvement": "actions-de-mouvement",
    "Action de Blocage": "actions-de-blocage", "Actions de Blocage": "actions-de-blocage",
    "Action de Blitz": "actions-de-blitz", "Actions de Blitz": "actions-de-blitz",
    "Action de Passe": "actions-de-passe", "Actions de Passe": "actions-de-passe",
    "Action de Transmission": "actions-de-transmission", "Actions de Transmission": "actions-de-transmission",
    "Action d'Agression": "actions-d-agression", "Actions d'Agression": "actions-d-agression",
    "Action de Lancer de Coéquipier": "actions-de-lancer-de-coequipier", "Actions de Lancer de Coéquipier": "actions-de-lancer-de-coequipier",
    "Action de Sécurisation du Ballon": "actions-de-securisation-du-ballon", "Actions de Sécurisation du Ballon": "actions-de-securisation-du-ballon",
    "Jeu en Ligue": "jeu-en-ligue", "Jeu Égal": "jeu-egal", "Jeu Hors-concours": "jeu-hors-concours",
    "Coups de Pouce": "acheter-des-coups-de-pouce", "Coup de Pouce": "acheter-des-coups-de-pouce",
    "Prières à Nuffle": "prieres-a-nuffle", "Prière à Nuffle": "prieres-a-nuffle",
    "Catégorie d'Équipe": "categories-d-equipe", "Catégories d'Équipe": "categories-d-equipe",
    "Fiche d'Équipe": "fiches-d-equipe", "Fiches d'Équipe": "fiches-d-equipe",
    "Tableau d'Élimination": "tableau-d-elimination", "Tableau de Blessure": "tableau-de-blessure",
    "Commotion": "commotion", "Blessure Sérieuse": "blessure-serieuse", "Séquelle": "sequelle",
    "Touchdown": "touchdown", "Touchdowns": "touchdown",
    "Star Players": "les-star-players", "Méga-stars": "les-star-players", "Méga-star": "les-star-players",
    "Ligues d'Équipes": "les-ligues-d-equipes",
    "Compétences Générales": "competences-generales", "Compétences d'Agilité": "competences-d-agilite",
    "Compétences de Force": "competences-de-force", "Compétences de Passe": "competences-de-passe",
    "Compétences de Mutation": "competences-de-mutation", "Compétences Scélérates": "competences-scelerates",
    "Favoris de": "favori-de", "Favori de": "favori-de", "Chantage & Corruption": "chantage-et-corruption",
}
# Titres d'équipe qui sont aussi des noms de dieux (« Favoris de Khorne ») : jamais reliés à l'équipe.
SKIP_TITLES = {"Khorne", "Nurgle"}
# Titres trop courants pour être reliés sans contexte : seulement après « Compétence » ou « Trait ».
CONTEXT_ONLY = {"Passe", "Réception", "Saut", "Pro", "Tacle", "Chef", "Garde", "Lutte", "Parade", "Sprint", "Microbe", "Minus"}
WORD = r"[\wÀ-ÿŒœ'-]"


def read(path):
    text = path.read_text(encoding="utf-8")
    head, body = text.split("\n---\n", 1) if text.startswith("---\n") else ("", text)
    return text, head + "\n---\n", body


def title_of(head):
    match = re.search(r"^title: (.+)$", head, re.M)
    return match.group(1).strip() if match else None


def build_terms():
    terms = {}
    for folder, kind in TERM_FOLDERS.items():
        for path in sorted((CONTENT / folder).glob("*.txt")):
            _, head, _ = read(path)
            title = title_of(head)
            if not title:
                continue
            base = re.sub(r"\s*\(X\+?\)$", "", title)  # « Solitaire (X+) » est cité « Solitaire (4+) » : on relie « Solitaire »
            if base not in SKIP_TITLES:
                terms.setdefault(base, (path.stem, kind))
    for path in sorted((CONTENT / "univers").glob("*.txt")):  # les ligues
        _, head, _ = read(path)
        if re.search(r"^sortKey: 15\d$", head, re.M):
            terms.setdefault(title_of(head), (path.stem, "name"))
    for term, slug in RULE_TERMS.items():
        terms.setdefault(term, (slug, "rule"))
    existing = {p.stem for p in CONTENT.glob("*/*.txt")}
    return {t: v for t, v in terms.items() if v[0] in existing and len(t) >= 3}


def link_body(body, own_slug, terms, pattern):
    # Les sections === … === gardent leur texte ; on relie le texte officiel et les notes, pas la traduction.
    parts = re.split(r"(^=== [a-z]+ ===$)", body, flags=re.M)
    linked = set(re.findall(r"\[wiki=([a-z0-9-]+)\]", body))
    added = []
    section = "texte"
    out = []
    for part in parts:
        header = re.match(r"^=== ([a-z]+) ===$", part)
        if header:
            section = header.group(1)
            out.append(part)
            continue
        if section not in ("texte", "notes", "conseils", "historique"):
            out.append(part)
            continue
        lines = []
        for line in part.split("\n"):
            if re.fullmatch(r"\s*\[b\].*\[/b\]\s*", line) and "[wiki=" not in line and len(line) < 160:
                lines.append(line)  # titre en gras
                continue
            pieces = re.split(r"(\[wiki=[^\]]+\].*?\[/wiki\]|\[url[^\]]*\].*?\[/url\]|\[img[^\]]*\].*?\[/img\])", line)
            for i in range(0, len(pieces), 2):
                def repl(match):
                    term = match.group(0)
                    slug, kind = terms[term]
                    if slug == own_slug or slug in linked:
                        return term
                    before = pieces[i][: match.start()]
                    if kind == "skill" and re.search(r"(\bde |\bdu |\bd'|\bd’)$", before):
                        return term
                    if term in CONTEXT_ONLY and not re.search(r"(Compétences?|Traits?) $", before):
                        return term
                    linked.add(slug)
                    added.append(term)
                    return f"[wiki={slug}]{term}[/wiki]"
                pieces[i] = pattern.sub(repl, pieces[i])
            lines.append("".join(pieces))
        out.append("\n".join(lines))
    return "".join(out), added


def main():
    terms = build_terms()
    alternatives = sorted(terms, key=len, reverse=True)
    pattern = re.compile(rf"(?<!{WORD})(?:{'|'.join(re.escape(t) for t in alternatives)})(?!{WORD})")
    total, files, samples = 0, 0, []
    for path in sorted(CONTENT.glob("*/*.txt")):
        if path.parent.name == "joueurs":
            continue
        text, head, body = read(path)
        new_body, added = link_body(body, path.stem, terms, pattern)
        if not added:
            continue
        total += len(added)
        files += 1
        if len(samples) < 12:
            samples.append(f"{path.parent.name}/{path.stem} : {', '.join(added[:8])}")
        if WRITE:
            with open(path, "w", encoding="utf-8", newline="") as handle:
                handle.write(head + new_body)
    print(f"{len(terms)} termes ; {total} liens {'ajoutés' if WRITE else 'à ajouter'} dans {files} fiches")
    for line in samples:
        print(" ", line)


main()
