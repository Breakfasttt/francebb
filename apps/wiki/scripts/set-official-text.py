"""
Saisie du livre (carte 229, lot 5) : remplit le texte officiel d'une fiche de apps/wiki/content sans toucher au reste.

  python -I scripts/set-official-text.py <rubrique> <adresse> <référence> [champs JSON] < texte.txt

- <rubrique> : dossier de content (competences, traits…) ; <adresse> : nom du fichier sans .txt ;
- <référence> : sourceRef, ex. « page 123 » ; [champs JSON] : champs à ajouter ou remplacer, ex. '{"usage":"Active"}' ;
- le texte officiel (BBCode, mot pour mot) est lu sur l'entrée standard ; entrée vide = texte gardé, champs seuls modifiés.
Si la fiche n'existe pas, elle est créée avec le titre donné par le champ "title" du JSON (obligatoire alors).
Les sections === traduction / notes / conseils / historique === déjà présentes sont gardées.
"""
import json
import re
import sys
from pathlib import Path

TYPES = {"competences": "SKILL", "traits": "TRAIT", "regles": "RULE", "equipes": "TEAM", "joueurs": "POSITIONAL", "star-players": "STAR_PLAYER",
         "prieres-a-nuffle": "PRAYER", "coups-de-pouce": "INDUCEMENT", "regles-speciales": "SPECIAL_RULE", "meteo": "WEATHER",
         "coup-d-envoi": "KICKOFF", "blessures": "CASUALTY", "faq": "FAQ", "naf": "NAF", "univers": "LORE", "mots-cles": "KEYWORD"}

section, slug, ref = sys.argv[1], sys.argv[2], sys.argv[3]
extra = json.loads(sys.argv[4]) if len(sys.argv) > 4 else {}
text = sys.stdin.buffer.read().decode("utf-8").replace("\r\n", "\n").strip()
path = Path("content") / section / f"{slug}.txt"

if path.exists():
    raw = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    match = re.match(r"^---\n(.*?)\n---\n?(.*)$", raw, re.S)
    header_lines, body = match.group(1).split("\n"), match.group(2)
else:
    if "title" not in extra:
        sys.exit(f"{path} n'existe pas : donne son titre dans le JSON (\"title\")")
    header_lines, body = [f"type: {TYPES[section]}", f"title: {extra['title']}", "sourceKind: GW_BOOK", "sourceRef: "], ""

header = {}
order = []
for line in header_lines:
    key, _, value = line.partition(":")
    header[key.strip()] = value.strip()
    order.append(key.strip())

if "title" in extra:
    header["title"] = extra.pop("title")
if "sortKey" in extra:
    header["sortKey"] = str(extra.pop("sortKey"))
    if "sortKey" not in order:
        order.insert(2, "sortKey")
header["sourceKind"] = "GW_BOOK"
header["sourceRef"] = ref
fields = json.loads(header["fields"]) if header.get("fields") else {}
fields.update(extra)
if fields:
    header["fields"] = json.dumps(fields, ensure_ascii=False)
    if "fields" not in order:
        order.append("fields")

sections = re.split(r"^(=== (?:traduction|notes|conseils|historique) ===)$", body, flags=re.M)
rest = "".join(sections[1:]).strip("\n")
if not text:
    # Rien sur l'entrée standard : seuls les champs changent, le texte officiel déjà saisi est gardé
    text = sections[0].strip()
out = "---\n" + "\n".join(f"{key}: {header[key]}" for key in order if key in header) + "\n---\n" + text + "\n"
if rest:
    out += rest + "\n"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(out, encoding="utf-8", newline="\n")
print(f"{path} : {len(text)} caractères")
