"""
Contenu de jeu des Spike! Journal 19 à 23 (carte 229) : ligues à thème, Coups de Pouce, terrains et ballons,
règles spéciales et achievements, règles du Sevens. Texte anglais d'origine, repris du site communautaire Blood Bowl
Base (bloodbowlbase.ru/bb2025/spike_journal/issue_<n>/), en texte officiel ; la traduction française (non officielle)
s'ajoute dans la section === traduction === et n'est jamais écrasée par ce script.

  python -I scripts/spike-from-base.py <spike.json>        (depuis apps/wiki)

<spike.json> : le texte de chaque numéro, extrait du HTML (intertitres marqués @@H2, @@H3, @@H4).
"""
import json
import re
import sys
from pathlib import Path

ISSUES = {
    19: ("Bretonniens", "2025"),
    20: ("Rois des Tombes", "novembre 2025"),
    21: ("Hauts Elfes", "mars 2026"),
    22: ("Blood Bowl Sevens", "août 2026"),
    23: ("Gobelins de la Nuit", "novembre 2026"),
}
# Fiches par numéro : (adresse, titre, rubrique, intertitres H2 repris)
PAGES = {
    19: [("jolly-jouster-cup", "Jolly Jouster Cup (ligue bretonnienne)", "regles", ["THE JOLLY JOUSTER CUP"]),
         ("terrain-cour-bretonne-et-ballons", "Terrain de la Cour bretonne et ballons bretonniens", "regles", ["Bretonnian Courtyard Blood Bowl Pitch", "Bretonnian Balls"]),
         ("regles-speciales-et-achievements-spike-19", "Règles spéciales et Achievements (Spike! 19)", "regles", ["Special Rules and Achievements"])],
    20: [("khemri-classic-cup", "Khemri Classic Cup (ligue des Rois des Tombes)", "regles", ["KHEMRI CLASSIC CUP"]),
         ("terrain-catacombes-de-la-pyramide-et-ballons", "Terrain des Catacombes de la Pyramide et ballons des Rois des Tombes", "regles", ["Pyramid Catacombs Blood Bowl Pitch", "Tomb Kings Balls"]),
         ("regles-speciales-et-achievements-spike-20", "Règles spéciales et Achievements (Spike! 20)", "regles", ["Special rules & achievements"])],
    21: [("spectacle-de-la-flamme-eternelle", "Spectacle of the Flame Eternal (ligue des Hauts Elfes)", "regles", ["SPECTACLE OF THE FLAME ETERNAL!"]),
         ("terrain-elven-opulence-et-ballons", "Terrain Elven Opulence et ballons des Hauts Elfes", "regles", ["Elven Opulence Blood Bowl Pitch", "High Elf Balls"]),
         ("regles-speciales-et-achievements-spike-21", "Règles spéciales et Achievements (Spike! 21)", "regles", ["Special Rules and Achievements"])],
    22: [("sevens-le-terrain", "Sevens : le terrain", "regles", ["THE BLOOD BOWL SEVENS PITCH"]),
         ("sevens-recruter-une-equipe", "Sevens : recruter une équipe", "regles", ["DRAFTING A BLOOD BOWL SEVENS TEAM"]),
         ("sevens-jouer-un-match", "Sevens : jouer un match", "regles", ["PLAYING BLOOD BOWL SEVENS"]),
         ("sevens-jeu-en-ligue", "Sevens : Jeu en Ligue", "regles", ["LEAGUE PLAY"]),
         ("sevens-jeu-egal", "Sevens : Jeu Égal", "regles", ["MATCHED PLAY"]),
         ("sevens-categories-d-equipe", "Sevens : catégories d'équipe", "regles", ["SEVENS TEAM TIERS"])],
    23: [("mad-cap-clash", "Mad Cap Clash (ligue des Gobelins de la Nuit)", "regles", ["THE MAD CAP CLASH!"]),
         ("terrain-caverne-des-gobelins-de-la-nuit-et-ballons", "Terrain de la Caverne des Gobelins de la Nuit et ballons", "regles", ["Night Goblin Cavern Pitch", "Night Goblin Balls"])],
}
# Coups de Pouce tirés d'une ligue : (numéro, intertitre H4) -> (adresse, titre français, ligue)
INDUCEMENTS = {
    (19, "0-1 Bretonnian Pastries"): ("patisseries-bretonniennes", "Pâtisseries Bretonniennes", "Jolly Jouster Cup"),
    (19, "0-1 Bretonnian Damsel"): ("damoiselle-bretonnienne", "Damoiselle Bretonnienne", "Jolly Jouster Cup"),
    (20, "0-1 Canopic Jar"): ("vase-canope", "Vase Canope", "Khemri Classic Cup"),
}
SORT = {19: 200, 20: 210, 21: 220, 22: 230, 23: 240}


def sections(text):
    """Découpe un numéro en blocs H2 : {intertitre: texte}."""
    out, current = {}, None
    for line in text.split("\n"):
        if line.startswith("@@H2 "):
            current = line[5:].strip()
            out[current] = []
        elif current:
            out[current].append(line)
    return {k: "\n".join(v).strip() for k, v in out.items()}


def to_bbcode(text):
    lines = text.split("\n")
    out, i = [], 0
    while i < len(lines):
        line = lines[i]
        if line == "|":  # tableau : une ligne « | », puis une cellule par ligne
            rows = []
            while i < len(lines) and (lines[i] == "|" or lines[i].endswith(" |") or lines[i] == ""):
                if lines[i] == "|":
                    rows.append([])
                elif lines[i].endswith(" |") and rows:
                    rows[-1].append(lines[i][:-2].strip())
                i += 1
            rows = [r for r in rows if r]
            if rows:
                cell = lambda tag, c: f"[{tag}]{c}[/{tag}]"
                body = [f"[tr]{''.join(cell('th', c) for c in rows[0])}[/tr]"] + [f"[tr]{''.join(cell('td', c) for c in r)}[/tr]" for r in rows[1:]]
                out.append("[table]\n" + "\n".join(body) + "\n[/table]")
            continue
        if line.startswith("- "):
            items = []
            while i < len(lines) and (lines[i].startswith("- ") or (lines[i] == "" and i + 1 < len(lines) and lines[i + 1].startswith("- "))):
                if lines[i].startswith("- "):
                    items.append(lines[i][2:].strip())
                i += 1
            out.append("[list]\n" + "\n".join(f"[*]{it}" for it in items) + "\n[/list]")
            continue
        m = re.match(r"^@@H([34]) (.+)$", line)
        out.append(f"[b]{m.group(2).strip()}[/b]" if m else line)
        i += 1
    text = "\n".join(out)
    text = re.sub(r"\*\*(.+?)\*\*", r"[b]\1[/b]", text)
    text = re.sub(r"(?<![\w*])\*(?!\s)([^*\n]+?)\*(?!\w)", r"[i]\1[/i]", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def keep_translation(path):
    if not path.exists():
        return "", ""
    old = path.read_text(encoding="utf-8")
    parts = re.split(r"^(=== [a-z]+ ===)$", old, flags=re.M)
    keep = {parts[i][4:-4]: parts[i + 1].strip() for i in range(1, len(parts), 2)}
    return keep.get("traduction", ""), keep.get("notes", "")


def write(path, header, body, note):
    translation, notes = keep_translation(path)
    text = "\n".join(["---"] + [f"{k}: {v}" for k, v in header.items()] + ["---"]) + "\n" + body + "\n"
    if translation:
        text += "\n=== traduction ===\n" + translation + "\n"
    text += "\n=== notes ===\n" + (notes or note) + "\n"
    path.write_text(text, encoding="utf-8", newline="\n")


def main():
    data = json.load(open(sys.argv[1], encoding="utf-8"))
    count = 0
    for n, pages in PAGES.items():
        subject, date = ISSUES[n]
        blocks = sections(data[str(n)])
        ref = f"Spike! Journal {n} ({date}), texte repris par Blood Bowl Base (bloodbowlbase.ru/bb2025/spike_journal/issue_{n})"
        note = f"Contenu du [wiki=spike-journal-{n}]Spike! Journal {n}[/wiki] ({subject}), en anglais seulement ; texte repris du site communautaire Blood Bowl Base, à vérifier avec le magazine."
        for order, (slug, title, folder, heads) in enumerate(pages):
            parts = []
            for head in heads:
                block = blocks[head]
                # Coups de Pouce de la ligue : une fiche à part chacun
                for (issue, h4), (islug, ititle, league) in INDUCEMENTS.items():
                    if issue != n or f"@@H4 {h4}" not in block:
                        continue
                    start = block.index(f"@@H4 {h4}")
                    nxt = re.search(r"^@@H[234] ", block[start + 5:], flags=re.M)
                    chunk = block[start: start + 5 + nxt.start()] if nxt else block[start:]
                    block = block.replace(chunk, f"@@H4 {h4}\n\nVoir la fiche [wiki={islug}]{ititle}[/wiki].\n\n")
                    cost = re.search(r"\(([\d,]+) gold pieces\)", chunk)
                    fields = {"cost": int(cost.group(1).replace(",", "")) if cost else None, "max": h4.split(" ")[0], "access": f"{league} (ligue à thème, Spike! {n})"}
                    write(Path(f"content/coups-de-pouce/{islug}.txt"),
                          {"type": "INDUCEMENT", "title": ititle, "sortKey": SORT[n] + 50, "sourceKind": "COMMUNITY", "sourceRef": ref,
                           "fields": json.dumps({k: v for k, v in fields.items() if v is not None}, ensure_ascii=False)},
                          to_bbcode(chunk), note + f" Coup de Pouce de la ligue à thème [wiki={slug}]{league}[/wiki], si le Commissaire de la ligue le permet.")
                    count += 1
                parts.append((f"[b]{head}[/b]\n\n" if len(heads) > 1 else "") + to_bbcode(block))
            write(Path(f"content/{folder}/{slug}.txt"),
                  {"type": "RULE", "title": title, "sortKey": SORT[n] + order, "sourceKind": "COMMUNITY", "sourceRef": ref},
                  "\n\n".join(parts), note)
            count += 1
    print(f"{count} fiches écrites")


main()
