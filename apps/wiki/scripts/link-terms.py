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

Carte 231 :
- les termes de jeu sans page à eux (Turnover, Plaqué, Foncer, Zone de Tacle…) mènent à l'intertitre du chapitre qui
  les définit : [wiki=principes-generaux#t-le-turnover]Turnover[/wiki] ; dans ce chapitre même, un renvoi interne
  [goto=t-le-turnover]Turnover[/goto] ;
- « page 68 » mène au chapitre du livre qui couvre cette page (d'après la référence de source des fiches de règles).
"""
import unicodedata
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
    "Jet d'Armure": "armure-et-blessures", "Jets d'Armure": "armure-et-blessures",
    "Star Players": "les-star-players", "Méga-stars": "les-star-players", "Méga-star": "les-star-players",
    "Ligues d'Équipes": "les-ligues-d-equipes",
    "Compétences Générales": "competences-generales", "Compétences d'Agilité": "competences-d-agilite",
    "Compétences de Force": "competences-de-force", "Compétences de Passe": "competences-de-passe",
    "Compétences de Mutation": "competences-de-mutation", "Compétences Scélérates": "competences-scelerates",
    "Favoris de": "favori-de", "Favori de": "favori-de", "Chantage & Corruption": "chantage-et-corruption",
}
# Termes de jeu définis sous un intertitre d'un chapitre : terme du livre -> (adresse du chapitre, intertitre exact).
GAME_TERMS = {
    "Turnover": ("principes-generaux", "LE TURNOVER"), "Turnovers": ("principes-generaux", "LE TURNOVER"),
    "Relance d'Équipe": ("principes-generaux", "RELANCES D'ÉQUIPE"), "Relances d'Équipe": ("principes-generaux", "RELANCES D'ÉQUIPE"),
    "Relance de Compétence": ("principes-generaux", "RELANCES DE COMPÉTENCE"),
    "Dévier": ("principes-generaux", "DÉVIER"), "Dévie": ("principes-generaux", "DÉVIER"),
    "Valdinguer": ("principes-generaux", "VALDINGUER"), "Valdingue": ("principes-generaux", "VALDINGUER"),
    "Rebondir": ("principes-generaux", "BALLONS REBONDISSANTS"), "Rebondit": ("principes-generaux", "BALLONS REBONDISSANTS"),
    "Zone de Tacle": ("etat-des-joueurs", "ZONES DE TACLE"), "Zones de Tacle": ("etat-des-joueurs", "ZONES DE TACLE"),
    "Marqué": ("etat-des-joueurs", "MARQUER ET ÊTRE MARQUÉ"), "Marqués": ("etat-des-joueurs", "MARQUER ET ÊTRE MARQUÉ"),
    "Démarqué": ("etat-des-joueurs", "JOUEURS DÉMARQUÉS"), "Démarqués": ("etat-des-joueurs", "JOUEURS DÉMARQUÉS"),
    "Déconcentré": ("etat-des-joueurs", "DÉCONCENTRÉ"), "Déconcentrés": ("etat-des-joueurs", "DÉCONCENTRÉ"),
    "À Terre": ("etat-des-joueurs", "À TERRE"),
    "Sonné": ("etat-des-joueurs", "SONNÉ"), "Sonnés": ("etat-des-joueurs", "SONNÉ"),
    "Plaqué": ("etat-des-joueurs", "ÊTRE PLAQUÉ"), "Plaqués": ("etat-des-joueurs", "ÊTRE PLAQUÉ"),
    "Chuter": ("etat-des-joueurs", "CHUTER"), "Chute": ("etat-des-joueurs", "CHUTER"),
    "Se Relever": ("actions-de-mouvement", "SE RELEVER"),
    "Esquiver": ("actions-de-mouvement", "ESQUIVER"),
    "Foncer": ("actions-de-mouvement", "FONCER"),
    "Ramasser le Ballon": ("actions-de-mouvement", "RAMASSER LE BALLON"),
    "Attaquant Plaqué": ("actions-de-blocage", "ATTAQUANT PLAQUÉ"), "Les Deux Plaqués": ("actions-de-blocage", "LES DEUX PLAQUÉS"),
    "Défenseur Plaqué": ("actions-de-blocage", "DÉFENSEUR PLAQUÉ"),
    "Repoussé": ("actions-de-blocage", "REPOUSSÉ"), "Bousculé": ("actions-de-blocage", "BOUSCULÉ"),
    "Dé de Blocage": ("actions-de-blocage", "DÉS DE BLOCAGE"), "Dés de Blocage": ("actions-de-blocage", "DÉS DE BLOCAGE"),
    "Soutien Offensif": ("actions-de-blocage", "SOUTIENS OFFENSIFS"), "Soutiens Offensifs": ("actions-de-blocage", "SOUTIENS OFFENSIFS"),
    "Soutien Défensif": ("actions-de-blocage", "SOUTIENS DÉFENSIFS"), "Soutiens Défensifs": ("actions-de-blocage", "SOUTIENS DÉFENSIFS"),
    "Poussée à la Chaîne": ("actions-de-blocage", "POUSSÉES À LA CHAÎNE"), "Poussées à la Chaîne": ("actions-de-blocage", "POUSSÉES À LA CHAÎNE"),
    "Poussé dans le Public": ("actions-de-blocage", "POUSSÉ DANS LE PUBLIC"),
    "Poursuivre": ("actions-de-blocage", "POURSUIVRE"),
    "Jet de Blessure": ("armure-et-blessures", "JETS DE BLESSURE"), "Jets de Blessure": ("armure-et-blessures", "JETS DE BLESSURE"),
    "Jet d'Élimination": ("armure-et-blessures", "JETS D'ÉLIMINATION"), "Jets d'Élimination": ("armure-et-blessures", "JETS D'ÉLIMINATION"),
    "Blessé par le Public": ("armure-et-blessures", "BLESSÉ PAR LE PUBLIC"),
    "Apothicaire": ("armure-et-blessures", "APOTHICAIRES"), "Apothicaires": ("armure-et-blessures", "APOTHICAIRES"),
    "Prolongations": ("la-fin-d-une-phase", "PROLONGATIONS"), "Tirs au But": ("la-fin-d-une-phase", "TIRS AU BUT"),
    "Remise en Jeu": ("le-debut-d-une-phase", "REMISES EN JEU"), "Remises en Jeu": ("le-debut-d-une-phase", "REMISES EN JEU"),
    "Interception": ("actions-de-passe", "INTERCEPTIONS"), "Interceptions": ("actions-de-passe", "INTERCEPTIONS"),
    "Renvoi": ("actions-de-passe", "RENVOIS"), "Renvois": ("actions-de-passe", "RENVOIS"), "Renvoyé": ("actions-de-passe", "RENVOIS"),
    "Passe Précise": ("actions-de-passe", "PASSE PRÉCISE"), "Passe Imprécise": ("actions-de-passe", "PASSE IMPRÉCISE"),
    "Maladresse sur Passe": ("actions-de-passe", "MALADRESSE SUR PASSE"),
    "Temporiser": ("touchdown", "TEMPORISER"),
    "Facteur de Popularité": ("un-match-en-deux-mi-temps", "FACTEUR DE POPULARITÉ"),
    "Test d'Agilité": ("profils-de-joueurs-et-tests-de-caracteristiques", "7. AG – AGILITÉ"),
    "Tests d'Agilité": ("profils-de-joueurs-et-tests-de-caracteristiques", "7. AG – AGILITÉ"),
    "Caractéristique de Force": ("profils-de-joueurs-et-tests-de-caracteristiques", "6. F – FORCE"),
    "Caractéristique de Mouvement": ("profils-de-joueurs-et-tests-de-caracteristiques", "5. M – MOUVEMENT"),
    "Caractéristique d'Armure": ("profils-de-joueurs-et-tests-de-caracteristiques", "9. AR – ARMURE"),
    "Capacité de Passe": ("profils-de-joueurs-et-tests-de-caracteristiques", "8. CP – CAPACITÉ DE PASSE"),
    "Action Spéciale": ("le-tour-d-equipe", "ACTIONS SPÉCIALES"), "Actions Spéciales": ("le-tour-d-equipe", "ACTIONS SPÉCIALES"),
}


def heading_id(text):
    """Même repère que l'intertitre affiché (headingId de lib/wikiText.ts) : « LE TURNOVER » -> t-le-turnover."""
    plain = unicodedata.normalize("NFD", text)
    plain = "".join(c for c in plain if not unicodedata.combining(c)).lower()
    plain = re.sub(r"[^a-z0-9]+", "-", plain).strip("-")[:50].rstrip("-")
    return "t-" + (plain or "section")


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
    for term, (slug, heading) in GAME_TERMS.items():
        terms.setdefault(term, (f"{slug}#{heading_id(heading)}", "rule"))
    existing = {p.stem for p in CONTENT.glob("*/*.txt")}
    return {t: v for t, v in terms.items() if v[0].split("#")[0] in existing and len(t) >= 3}


def build_pages():
    """Page du livre -> chapitre de règles qui la couvre (la plus petite plage de pages l'emporte)."""
    ranges = []
    for path in sorted((CONTENT / "regles").glob("*.txt")):
        _, head, _ = read(path)
        if "sourceKind: GW_BOOK" not in head:
            continue
        ref = re.search(r"^sourceRef: pages? (\d+)(?:\s*(?:-|–|à)\s*(\d+))?\s*$", head, re.M)
        if ref:
            first, last = int(ref.group(1)), int(ref.group(2) or ref.group(1))
            ranges.append((last - first, first, last, path.stem))
    pages = {}
    for _, first, last, slug in sorted(ranges):
        for page in range(first, last + 1):
            pages.setdefault(page, slug)
    return pages


PAGE_REF = re.compile(r"(?<![\wÀ-ÿ])pages? (\d{1,3})(?![\d\wÀ-ÿ])")


def link_body(body, own_slug, terms, pattern, pages=None):
    # On relie le texte officiel, la traduction (affichée en premier pour un texte anglais), les notes, les conseils et
    # l'historique ; les liens ne sont posés qu'une fois par page cible dans toute la fiche.
    parts = re.split(r"(^=== [a-z]+ ===$)", body, flags=re.M)
    linked = set(re.findall(r"\[wiki=([a-z0-9#-]+)\]", body)) | {f"{own_slug}#{a}" for a in re.findall(r"\[goto=([a-z0-9-]+)\]", body)}
    added = []
    section = "texte"
    out = []
    for part in parts:
        header = re.match(r"^=== ([a-z]+) ===$", part)
        if header:
            section = header.group(1)
            out.append(part)
            continue
        if section not in ("texte", "traduction", "notes", "conseils", "historique"):
            out.append(part)
            continue
        lines = []
        current_heading = None
        first_text_line = section == "texte"
        for line in part.split("\n"):
            if first_text_line and line.strip():
                first_text_line = False
                if re.fullmatch(r"\s*\[b\][^\[\]]{160,}\[/b\]\s*", line):
                    lines.append(line)  # chapeau d'ambiance : un lien l'empêcherait d'être reconnu (italique, replié)
                    continue
            if re.fullmatch(r"\s*\[b\].*\[/b\]\s*", line) and "[wiki=" not in line and len(line) < 160:
                inner = re.sub(r"^\s*\[b\]|\[/b\]\s*$", "", line)
                if re.search(r"[A-ZÀ-Þ]", inner) and not re.search(r"[a-zß-ÿ]", inner):
                    current_heading = heading_id(inner)
                lines.append(line)  # titre en gras
                continue
            pieces = re.split(r"(\[wiki=[^\]]+\].*?\[/wiki\]|\[goto=[^\]]+\].*?\[/goto\]|\[url[^\]]*\].*?\[/url\]|\[img[^\]]*\].*?\[/img\])", line)
            for i in range(0, len(pieces), 2):
                def repl(match):
                    term = match.group(0)
                    slug, kind = terms[term]
                    page_slug, _, anchor = slug.partition("#")
                    if slug in linked or (page_slug == own_slug and not anchor):
                        return term
                    before = pieces[i][: match.start()]
                    if kind == "skill" and re.search(r"(\bde |\bdu |\bd'|\bd’)$", before):
                        return term
                    if term in CONTEXT_ONLY and not re.search(r"(Compétences?|Traits?) $", before):
                        return term
                    linked.add(slug)
                    added.append(term)
                    if page_slug == own_slug:
                        if anchor == current_heading:
                            linked.discard(slug)
                            added.pop()
                            return term  # déjà sous cet intertitre : un renvoi ne mènerait nulle part
                        return f"[goto={anchor}]{term}[/goto]"  # sur la page même : renvoi vers son intertitre
                    return f"[wiki={slug}]{term}[/wiki]"
                pieces[i] = pattern.sub(repl, pieces[i])
                if pages:
                    def page_repl(match):
                        target = pages.get(int(match.group(1)))
                        key = f"page:{match.group(1)}"
                        if not target or target == own_slug or key in linked:
                            return match.group(0)
                        linked.add(key)
                        added.append(match.group(0))
                        return f"[wiki={target}]{match.group(0)}[/wiki]"
                    pieces[i] = PAGE_REF.sub(page_repl, pieces[i])
            lines.append("".join(pieces))
        out.append("\n".join(lines))
    return "".join(out), added


def main():
    terms = build_terms()
    pages = build_pages()
    alternatives = sorted(terms, key=len, reverse=True)
    pattern = re.compile(rf"(?<!{WORD})(?:{'|'.join(re.escape(t) for t in alternatives)})(?!{WORD})")
    total, files, samples = 0, 0, []
    only = next((arg.split("=", 1)[1].split(",") for arg in sys.argv[1:] if arg.startswith("--fiches=")), None)
    for path in sorted(CONTENT.glob("*/*.txt")):
        if path.parent.name in ("joueurs", "rubriques"):
            continue
        if only and path.stem not in only:
            continue
        text, head, body = read(path)
        new_body, added = link_body(body, path.stem, terms, pattern, pages)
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
