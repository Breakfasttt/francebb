"""
Saisie des cartes de Star Players du livre (carte 229, lot 5) : remplit la fiche content/star-players/<adresse>.txt
d'un Star Player (profil, équipes, règle spéciale mot pour mot), sans toucher aux notes, et signale les écarts avec les
données d'avant. Une carte du livre qui n'a pas de fiche en crée une.

  python -I scripts/star-from-book.py < stars.json

Format : liste de {"slug": "...", "name": "...", "page": "page 195", "ma":"7","st":"1","ag":"2+","pa":"-","av":"6+",
  "cost": 80000, "skills": [...], "playsFor": [...], "keywords": [...], "ruleName": "Rage Aveugle", "rule": "texte",
  "pairCost": "250 000" (facultatif : Star Players recrutés par paire, coût indiqué « pour les deux »)}
"""
import json
import re
import sys
from pathlib import Path

DIR = Path("content/star-players")


def read(path):
    raw = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", raw, re.S)
    header = {}
    for line in m.group(1).split("\n"):
        k, _, v = line.partition(":")
        header[k.strip()] = v.strip()
    return header, m.group(2)


for star in json.loads(sys.stdin.buffer.read().decode("utf-8")):
    path = DIR / f"{star['slug']}.txt"
    if path.exists():
        header, body = read(path)
        old = json.loads(header.get("fields") or "{}")
        parts = re.split(r"^(=== (?:traduction|notes|conseils|historique) ===)$", body, flags=re.M)
        tail = "".join(parts[1:]).strip("\n")
        # Le résumé repris des anciennes données disparaît une fois le texte du livre saisi
        tail = re.sub(r"^=== notes ===\nRésumé de la règle spéciale \(à remplacer par le texte du livre\)[^\n]*\n?", "", tail).strip("\n")
    else:
        header, old, tail = {}, {}, ""
        print(f"  {star['slug']} : nouvelle fiche")
    new = {k: star[k] for k in ["ma", "st", "ag", "pa", "av", "cost", "skills", "playsFor", "keywords"] if k in star}
    new["specialRule"] = star["ruleName"]
    diff = {k: (old.get(k), v) for k, v in new.items() if old.get(k) != v and k not in ("keywords", "playsFor", "specialRule", "skills")}
    if old.get("skills") is not None and sorted(old.get("skills")) != sorted(new.get("skills", [])):
        diff["skills"] = (old.get("skills"), new.get("skills"))
    if diff:
        print(f"  {star['slug']} : {diff}")
    old.update(new)
    lines = ["---", "type: STAR_PLAYER", f"title: {star['name']}", "sourceKind: GW_BOOK", f"sourceRef: {star['page']}", "fields: " + json.dumps(old, ensure_ascii=False), "---",
             (f"[b]PO pour les deux :[/b] {star['pairCost']}\n\n" if star.get("pairCost") else "") + f"[b]RÈGLE SPÉCIALE[/b]\n[b]{star['ruleName']} :[/b] {star['rule']}"]
    if tail:
        lines.append(tail)
    path.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
print("ok")
