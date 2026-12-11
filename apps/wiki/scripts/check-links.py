"""
Contrôle des liens des fiches (carte 231) : chaque [wiki=page] mène à une fiche qui existe, chaque [wiki=page#repere]
à un intertitre de cette fiche, chaque [goto=repere] à un repère de la même fiche. Les repères des intertitres sont
calculés comme à l'affichage (lib/wikiText.ts : ligne « [b]TITRE EN CAPITALES[/b] » seule, « t- » + titre simplifié).

  python -I scripts/check-links.py     (code de sortie 1 s'il y a un lien cassé)
"""
import re
import sys
import unicodedata
from pathlib import Path

CONTENT = Path("content")
HEADING = re.compile(r"^\[b\]([^\[\]\n]{2,80})\[/b\][ \t\r]*$", re.M)
SECTION_IDS = {"texte-officiel", "precisions", "historique-regles", "notes", "conseils", "voir-aussi", "joueurs", "star-players-disponibles"}


def heading_ids(text):
    ids, seen = set(), {}
    for match in HEADING.finditer(text):
        inner = match.group(1)
        if not re.search(r"[A-ZÀ-Þ]", inner) or re.search(r"[a-zß-ÿ]", inner):
            continue
        plain = "".join(c for c in unicodedata.normalize("NFD", inner) if not unicodedata.combining(c)).lower()
        base = "t-" + (re.sub(r"[^a-z0-9]+", "-", plain).strip("-")[:50].rstrip("-") or "section")
        seen[base] = seen.get(base, 0) + 1
        ids.add(base if seen[base] == 1 else f"{base}-{seen[base]}")
    return ids


files = {path.stem: path.read_text(encoding="utf-8") for path in CONTENT.glob("*/*.txt")}
anchors = {slug: heading_ids(text) | set(re.findall(r"\[anchor=([a-z0-9-]+)\]", text)) for slug, text in files.items()}
broken = 0
for slug, text in sorted(files.items()):
    for target, anchor in re.findall(r"\[wiki=([a-z0-9-]+)(?:#([a-z0-9-]+))?\]", text):
        if target not in files:
            broken += 1
            print(f"{slug} : page inconnue « {target} »")
        elif anchor and anchor not in anchors[target]:
            broken += 1
            print(f"{slug} : intertitre inconnu « {target}#{anchor} »")
    for anchor in re.findall(r"\[goto=([a-z0-9-]+)\]", text):
        if anchor not in anchors[slug] and anchor not in SECTION_IDS:
            broken += 1
            print(f"{slug} : repère inconnu « {anchor} »")
print(f"{len(files)} fiches ; {broken} lien(s) cassé(s).")
sys.exit(1 if broken else 0)
