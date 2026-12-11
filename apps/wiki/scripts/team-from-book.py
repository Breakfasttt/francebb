"""
Saisie d'une Fiche d'Équipe du livre (carte 229, lot 5) : met à jour la fiche de l'équipe et celles de ses joueurs
dans apps/wiki/content, d'après une description JSON lue sur l'entrée standard, et signale les écarts avec les
données d'avant (rosters du dépôt).

  python -I scripts/team-from-book.py < equipe.json

Format :
  {"slug": "amazones", "title": "Amazones", "page": "page 161", "text": "texte officiel (BBCode)",
   "fields": {"leagues": [...], "specialRules": [...], "rerollCost": 60000, "apothecary": true},
   "players": [{"name": "Guerrière Aigle", "keywords": ["Humain", "Trois-Quarts"], "qty": "0-16", "cost": 50000,
                "ma": "6", "st": "3", "ag": "3+", "pa": "4+", "av": "8+", "skills": ["Esquive"],
                "primary": "G", "secondary": "A, F", "slug": "facultatif"}]}
Les joueurs absents du livre mais présents dans le dépôt sont listés (à trier à la main) ; rien n'est supprimé.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

CONTENT = Path("content")


def slugify(text):
    text = unicodedata.normalize("NFD", text)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn").lower()
    text = re.sub(r"[’']", "-", text)
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text[:80]


def read(path):
    raw = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", raw, re.S)
    header, order = {}, []
    for line in m.group(1).split("\n"):
        k, _, v = line.partition(":")
        header[k.strip()] = v.strip()
        order.append(k.strip())
    return header, order, m.group(2)


def write(path, header, order, body):
    for key in header:
        if key not in order:
            order.append(key)
    out = "---\n" + "\n".join(f"{k}: {header[k]}" for k in order if k in header and header[k] != "") + "\n---\n" + body.strip("\n") + "\n"
    out = out.replace("\nsourceRef: \n", "\n")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(out, encoding="utf-8", newline="\n")


spec = json.loads(sys.stdin.buffer.read().decode("utf-8"))
team_path = CONTENT / "equipes" / f"{spec['slug']}.txt"
if team_path.exists():
    header, order, body = read(team_path)
    fields = json.loads(header.get("fields") or "{}")
    rest = re.split(r"^(=== (?:traduction|notes|conseils|historique) ===)$", body, flags=re.M)
    tail = "".join(rest[1:]).strip("\n")
else:
    header, order, fields, tail = {"type": "TEAM", "title": spec["title"]}, ["type", "title"], {}, ""
before = dict(fields)
fields.update(spec.get("fields", {}))
header.update({"title": spec["title"], "sourceKind": "GW_BOOK", "sourceRef": spec["page"], "fields": json.dumps(fields, ensure_ascii=False)})
write(team_path, header, order, spec.get("text", "") + ("\n" + tail if tail else ""))
changes = {k: (before.get(k), v) for k, v in fields.items() if before.get(k) != v}
print(f"équipe {spec['slug']} : {len(changes)} champ(s) changé(s) {changes if changes else ''}")

seen = set()
for index, p in enumerate(spec["players"], start=1):
    slug = p.get("slug") or f"{spec['slug']}-{slugify(p['name'])}"
    seen.add(slug)
    path = CONTENT / "joueurs" / f"{slug}.txt"
    keys = ["qty", "ma", "st", "ag", "pa", "av", "cost", "skills", "primary", "secondary", "keywords"]
    new = {k: p[k] for k in keys if k in p}
    if path.exists():
        header, order, body = read(path)
        old = json.loads(header.get("fields") or "{}")
        diff = {k: (old.get(k), v) for k, v in new.items() if old.get(k) != v and k not in ("primary", "secondary", "keywords")}
        if diff:
            print(f"  {slug} : {diff}")
        old.update(new)
        fields_out = old
    else:
        header, order, body = {"type": "POSITIONAL"}, ["type"], ""
        fields_out = new
        print(f"  {slug} : nouveau joueur")
    header.update({"title": p["name"], "sortKey": str(index), "parent": spec["slug"], "sourceKind": "GW_BOOK", "sourceRef": spec["page"], "fields": json.dumps(fields_out, ensure_ascii=False)})
    for key in ["title", "sortKey", "parent", "sourceKind", "sourceRef", "fields"]:
        if key not in order:
            order.append(key)
    write(path, header, ["type", "title", "sortKey", "parent", "sourceKind", "sourceRef", "fields"], body)

for path in sorted((CONTENT / "joueurs").glob(f"{spec['slug']}-*.txt")):
    if path.stem not in seen:
        header, _, _ = read(path)
        if header.get("parent") == spec["slug"]:
            print(f"  ABSENT DU LIVRE : {path.stem} ({header.get('title')})")
