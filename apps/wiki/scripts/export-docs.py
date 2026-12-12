"""
Export des règles du wiki en Markdown dans docs/regles/ (carte 229), pour l'IA du projet : quand elle doit vérifier
une règle, elle cherche dans ces fichiers (Grep) au lieu de lire le PDF. Ils remplacent l'ancien docs/regles/lrb_s3.txt.
Le contenu vient de apps/wiki/content/ (texte du livre 2025 recopié mot pour mot) : relancer le script après chaque
saisie. Les fichiers générés ne se modifient pas à la main.

  python -I scripts/export-docs.py        (depuis apps/wiki)

Rangement, comme le wiki :
  docs/regles/README.md                 sommaire et mode d'emploi
  docs/regles/regles/<page>.md          un fichier par chapitre des règles (déroulement, actions, ligue, jeu égal…)
  docs/regles/equipes/<équipe>.md       une équipe, avec le tableau de ses joueurs
  docs/regles/<rubrique>.md             les autres rubriques, une fiche par titre (compétences, traits, Star Players…)
"""
import json
import re
import shutil
from pathlib import Path

CONTENT = Path("content")
OUT = Path("../../docs/regles")

SECTIONS = [
    ("regles", "Règles du jeu", "dir"),
    ("competences", "Compétences", "file"),
    ("traits", "Traits", "file"),
    ("equipes", "Équipes", "dir"),
    ("star-players", "Star Players", "file"),
    ("mots-cles", "Mots-clés des joueurs (postes et peuples)", "file"),
    ("prieres-a-nuffle", "Prières à Nuffle", "file"),
    ("coups-de-pouce", "Coups de Pouce", "file"),
    ("regles-speciales", "Règles spéciales d'équipe", "file"),
    ("meteo", "Météo", "file"),
    ("coup-d-envoi", "Événements de coup d'envoi", "file"),
    ("blessures", "Blessures", "file"),
    ("univers", "Univers du Blood Bowl (histoire, ligues, anecdotes)", "file"),
    ("faq", "FAQ Games Workshop", "file"),
    ("naf", "Recommandations NAF", "file"),
]

LABELS = {
    "category": "Catégorie", "usage": "Type", "mandatory": "Obligatoire (*)", "elite": "Compétence d'élite", "tier": "Catégorie",
    "rerollCost": "Coût d'une relance", "apothecary": "Apothicaire", "leagues": "Ligues", "specialRules": "Règles spéciales",
    "cost": "Coût", "skills": "Compétences et traits", "playsFor": "Joue pour", "specialRule": "Règle spéciale",
    "keywords": "Mots-clés", "max": "Nombre maximum", "access": "Accès", "skillCategory": "Catégorie de compétences",
    "pairCost": "Coût de la paire", "roll": "Résultat du dé", "imageCaption": None, "image": None, "imageSource": None, "clarifies": "Règles précisées",
    "redirect": "Renvoie vers", "rubriques": "Rubriques", "group": None, "homeOrder": None, "homeHidden": None, "subgroups": None,
}
STATS = [("ma", "M"), ("st", "F"), ("ag", "AG"), ("pa", "CP"), ("av", "AR")]


def parse(path):
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    head, body = text[4:].split("\n---\n", 1) if text.startswith("---\n") else ("", text)
    meta = {}
    for line in head.split("\n"):
        if ": " in line:
            key, value = line.split(": ", 1)
            meta[key] = value
    fields = json.loads(meta.get("fields", "{}") or "{}")
    parts = re.split(r"^=== ([a-z]+) ===$", body, flags=re.M)
    sections = {"texte": parts[0].strip()}
    for i in range(1, len(parts), 2):
        sections[parts[i]] = parts[i + 1].strip()
    return {"slug": path.stem, "title": meta.get("title", path.stem), "sortKey": float(meta.get("sortKey") or 1e9),
            "ref": meta.get("sourceRef", ""), "kind": meta.get("sourceKind", ""), "parent": meta.get("parent"), "fields": fields, **sections}


def table_to_md(block):
    rows = re.findall(r"\[tr\](.*?)\[/tr\]", block, flags=re.S)
    lines = []
    for index, row in enumerate(rows):
        cells = [inline(c).replace("|", "\\|").replace("\n", " ").strip() for c in re.findall(r"\[t[hd]\](.*?)\[/t[hd]\]", row, flags=re.S)]
        lines.append("| " + " | ".join(cells) + " |")
        if index == 0:
            lines.append("|" + "---|" * len(cells))
    return "\n" + "\n".join(lines) + "\n"


def list_to_md(match):
    ordered = match.group(1) is not None
    items = [item.strip() for item in re.split(r"\[\*\]", match.group(2)) if item.strip()]
    return "\n" + "\n".join(f"{i + 1}. {item}" if ordered else f"- {item}" for i, item in enumerate(items)) + "\n"


def inline(text):
    text = re.sub(r"\[wiki(?:=[a-z0-9#-]+)?\](.*?)\[/wiki\]", r"\1", text, flags=re.S)
    text = re.sub(r"\[goto=[a-z0-9-]+\](.*?)\[/goto\]", r"\1", text, flags=re.S)
    text = re.sub(r"\[anchor=[a-z0-9-]+\]", "", text)
    text = re.sub(r"\[faq=([^\]]+)\](.*?)\[/faq\]", r"\2 *[FAQ \1, traduction non officielle]*", text, flags=re.S)
    text = re.sub(r"\[errata=([^\]]+)\](.*?)\[/errata\]", r"\2 *[Errata \1, traduction non officielle]*", text, flags=re.S)
    text = re.sub(r"\[faq\](.*?)\[/faq\]", r"\1 *[FAQ]*", text, flags=re.S)
    text = re.sub(r"\[errata\](.*?)\[/errata\]", r"\1 *[Errata]*", text, flags=re.S)
    text = re.sub(r"\[b\](.*?)\[/b\]", r"**\1**", text, flags=re.S)
    text = re.sub(r"\[i\](.*?)\[/i\]", r"*\1*", text, flags=re.S)
    text = re.sub(r"\[url=[^\]]*\](.*?)\[/url\]", r"\1", text, flags=re.S)
    text = re.sub(r"\[/?(?:sup|sub|mark|u|s|center|size(?:=[^\]]*)?|color(?:=[^\]]*)?)\]", "", text)
    return text


def to_md(text):
    if not text:
        return ""
    text = re.sub(r"\[table\](.*?)\[/table\]", lambda m: table_to_md(m.group(1)), text, flags=re.S)
    text = re.sub(r"\[list(=1)?\](.*?)\[/list\]", list_to_md, text, flags=re.S)
    # Encadré (exemple du livre, résumé) : une citation Markdown
    text = re.sub(r"\[box\](.*?)\[/box\]", lambda m: "\n".join("> " + line if line.strip() else ">" for line in m.group(1).strip().split("\n")), text, flags=re.S)
    text = inline(text)
    text = re.sub(r"^\*\*([^*\n]{2,90})\*\*$", r"#### \1", text, flags=re.M)  # titre en gras seul sur sa ligne
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def fields_md(fields):
    lines = []
    stats = [f"{label} {fields[key]}" for key, label in STATS if key in fields]
    if stats:
        lines.append("- **Caractéristiques** : " + ", ".join(stats))
    for key, value in fields.items():
        if any(key == s for s, _ in STATS) or key in ("qty", "primary", "secondary"):
            continue
        label = LABELS.get(key, key)
        if label is None or value in (False, "", []):
            continue
        if isinstance(value, list):
            value = ", ".join(map(str, value))
        elif value is True:
            value = "oui"
        elif isinstance(value, (int, float)) and "ost" in key:
            value = f"{value:,} po".replace(",", " ")
        lines.append(f"- **{label}** : {value}")
    return "\n".join(lines)


def entry_md(entry, level="##"):
    out = [f"{level} {entry['title']}"]
    source = {"GW_BOOK": "Livre de règles 2025 (à jour de la FAQ de mai 2026)", "GW_FAQ": "FAQ Games Workshop", "NAF": "NAF"}.get(entry["kind"], "")
    if source or entry["ref"]:
        out.append(f"*Source : {source}{', ' + entry['ref'] if entry['ref'] else ''}*")
    if entry["fields"]:
        out.append(fields_md(entry["fields"]))
    if entry.get("texte"):
        out.append(to_md(entry["texte"]))
    for key, label in (("traduction", "Traduction non officielle"), ("notes", "Notes du wiki (pas le texte officiel)"), ("historique", "Historique des règles (errata et FAQ)")):
        if entry.get(key):
            out.append(f"**{label}** :\n\n{to_md(entry[key])}")
    return "\n\n".join(part for part in out if part)


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text.rstrip() + "\n", encoding="utf-8", newline="\n")


def main():
    for child in OUT.glob("*"):
        if child.name == "lrb_s3.txt":
            continue
        shutil.rmtree(child) if child.is_dir() else child.unlink()
    players = {}
    for path in (CONTENT / "joueurs").glob("*.txt"):
        entry = parse(path)
        players.setdefault(entry["parent"], []).append(entry)
    index = ["# Règles de Blood Bowl 2025 (export du wiki)", "",
             "Texte du livre de règles officiel 2025, à jour de la FAQ de mai 2026, recopié mot pour mot dans le wiki "
             "(`apps/wiki/content/`) puis exporté ici par `apps/wiki/scripts/export-docs.py`. **Ne pas modifier ces fichiers "
             "à la main** : corriger le wiki, puis relancer le script. Règles © Games Workshop, pour vérifier une règle "
             "pendant le développement, pas pour être publiées telles quelles.", "",
             "Conventions : `*[FAQ]*` suit un commentaire de conception ajouté par la FAQ, `*[Errata]*` une règle corrigée "
             "par la FAQ ; `[?]` marque un mot illisible dans le livre ; les « Notes du wiki » ne sont pas du texte officiel.", "",
             "Chercher un terme : `Grep` sur ce dossier (les termes de jeu ont une majuscule : « Esquive », « Turnover »…).", ""]
    for section, label, mode in SECTIONS:
        entries = sorted((parse(p) for p in (CONTENT / section).glob("*.txt")), key=lambda e: (e["sortKey"], e["title"]))
        if not entries:
            continue
        if mode == "dir":
            index.append(f"## {label} (`{section}/`)\n")
            for entry in entries:
                body = entry_md(entry, "#")
                if section == "equipes":
                    roster = sorted(players.get(entry["slug"], []), key=lambda e: e["title"])
                    if roster:
                        rows = ["| Nb | Joueur | M | F | AG | CP | AR | Compétences | Accès principal | Accès secondaire | Coût |", "|---|---|---|---|---|---|---|---|---|---|---|"]
                        for p in roster:
                            f = p["fields"]
                            cost = f"{f['cost']:,} po".replace(",", " ") if isinstance(f.get("cost"), int) else ""
                            rows.append("| " + " | ".join([str(f.get("qty", "")), p["title"], *(str(f.get(k, "")) for k, _ in STATS), ", ".join(f.get("skills", [])), str(f.get("primary", "")), str(f.get("secondary", "")), cost]) + " |")
                        body += "\n\n## Joueurs\n\n" + "\n".join(rows)
                write(OUT / section / f"{entry['slug']}.md", body)
                index.append(f"- [{entry['title']}]({section}/{entry['slug']}.md)" + (f" — {entry['ref']}" if entry["ref"] else ""))
            index.append("")
        else:
            # Texte de la page de la rubrique (carte 232), s'il en a un : les tableaux des blessures, par exemple
            page = CONTENT / "rubriques" / f"rubrique-{section}.txt"
            head = ""
            if page.exists():
                rubric = parse(page)
                if rubric.get("texte") or rubric.get("notes"):
                    label = rubric["title"]
                    head = entry_md({**rubric, "fields": {}}, "##").split("\n", 1)[1].strip() + "\n\n---\n\n"
            body = f"# {label}\n\n" + head + "\n\n---\n\n".join(entry_md(e) for e in entries)
            write(OUT / f"{section}.md", body)
            index.append(f"## [{label}]({section}.md)\n\n{len(entries)} fiches : " + ", ".join(e["title"] for e in entries) + "\n")
    write(OUT / "README.md", "\n".join(index))
    print(f"docs/regles : {sum(1 for _ in OUT.rglob('*.md'))} fichiers")


main()
