"""
Errata et FAQ dans les fiches (carte 229) : chaque fiche montre le texte final, et sa section « Historique des
règles » garde ce qui a changé.

- FAQ de novembre 2026 (anglais seulement) : le passage du livre est remplacé par la traduction de l'errata, marquée
  `[errata=novembre 2026]` (ou `[faq=novembre 2026]` pour une réponse de la FAQ) ; l'historique donne l'avant (texte du
  livre) et l'après (traduction non officielle), avec un lien vers la fiche de la FAQ (texte anglais d'origine).
- Chiffres changés par un errata (coût, accès, compétences) : l'historique donne l'ancienne et la nouvelle valeur.
- FAQ de mai 2026, déjà intégrée au livre (passages `[faq]` et `[errata]`) : l'historique liste ces passages ; le
  livre ne donne pas le texte d'avant.

  python -I scripts/faq-history.py        (depuis apps/wiki ; relancer ne change rien)
"""
import re
from pathlib import Path

NOV = "novembre 2026"
NOV_TITLE = "FAQ de novembre 2026 (Designer's Commentary publié le 9 décembre 2026, en anglais seulement)"
MAY_TITLE = "FAQ de mai 2026 (intégrée au livre de règles)"

# Fiche : [(texte du livre, texte final), …], fiche de la FAQ
TEXT_CHANGES = {
    "competences/dans-le-mille": ([
        ("Quand ce joueur effectue une [wiki=actions-de-lancer-de-coequipier]Action de Lancer de Coéquipier[/wiki], si le résultat du lancer est un Lancer Superbe, alors le joueur lancé ne Valdingue pas avant d'atterrir et il atterrit sur la case cible.",
         "Quand ce joueur effectue une [wiki=actions-de-lancer-de-coequipier]Action de Lancer de Coéquipier[/wiki], il peut relancer un seul Valdingue. De plus, si le résultat du lancer est un Lancer Superbe, le joueur lancé Valdingue (2) au lieu de (3)."),
        ("Un joueur sans le Trait [wiki=lancer-de-coequipier]Lancer de Coéquipier[/wiki] ne peut pas avoir cette Compétence.",
         "Un joueur sans le Trait [wiki=lancer-de-coequipier]Lancer de Coéquipier[/wiki] ni le Trait [wiki=botter-de-coequipier]Botter de Coéquipier[/wiki] ne peut pas avoir cette Compétence."),
    ], "faq-2026-11-errata-dans-le-mille", "errata"),
    "competences/bras-muscle": ([
        ("Un joueur sans le Trait [wiki=lancer-de-coequipier]Lancer de Coéquipier[/wiki] ne peut pas avoir cette Compétence.",
         "Un joueur sans le Trait [wiki=lancer-de-coequipier]Lancer de Coéquipier[/wiki] ni le Trait [wiki=botter-de-coequipier]Botter de Coéquipier[/wiki] ne peut pas avoir cette Compétence."),
    ], "faq-2026-11-errata-bras-muscle", "errata"),
    "competences/appuis-surs": ([
        ("Chaque fois que ce joueur est censé être Plaqué ou Chute",
         "Chaque fois que ce joueur est censé être Plaqué ou Chuter pendant son activation"),
        (", jetez un D6. Sur un 6, ce joueur n'est pas Plaqué ou ne Chute pas. Si ceci se produit pendant son activation, il peut continuer son activation normalement et aucun Turnover ne s'ensuit.",
         ", jetez un D6. Sur un 6, ce joueur n'est pas Plaqué ou ne Chute pas. Si ceci se produit, il peut continuer son activation normalement et aucun Turnover ne s'ensuit."),
    ], "faq-2026-11-errata-appuis-surs", "errata"),
    "regles/actions-de-passe": ([
        ("Si le Test de Capacité de Passe est un 1 après l'application des modificateurs, ou si le jet est un 1 naturel, alors c'est une Maladresse sur Passe.",
         "Si le Test de Capacité de Passe est inférieur à 1 après l'application des modificateurs, ou si le jet est un 1 naturel, alors c'est une Maladresse sur Passe."),
    ], "faq-2026-11-errata-maladresse-sur-passe", "errata"),
    "regles-speciales/capitaine": ([
        ("Quand vous sélectionnez une Liste d'Équipe pour une équipe avec cette règle spéciale, vous pouvez désigner n'importe quel joueur sur votre liste de départ (à l'exception d'un [b]Gros Bras[/b]) pour qu'il soit le Capitaine de votre équipe. Un Capitaine gagne immédiatement la Compétence [wiki=pro]Pro[/wiki] sans augmenter son coût. De plus, si votre Capitaine est sur le terrain, chaque fois que vous utilisez une Relance d'Équipe vous pouvez jeter un D6 ; sur un jet de 6 naturel, la Relance d'Équipe est gratuite.",
         "Quand vous établissez une Liste d'Équipe pour une équipe avec cette règle spéciale, vous pouvez désigner n'importe quel joueur de votre liste de départ (à l'exception d'un [b]Gros Bras[/b]) comme Capitaine de votre équipe. Un Capitaine gagne immédiatement la Compétence [wiki=pro]Pro[/wiki] sans augmenter son coût. Toutefois, si votre Capitaine est retiré de votre liste, vous pouvez nommer un nouveau Capitaine lors de la Séquence d'Avant-match de votre prochaine Rencontre de Ligue."),
        (" [errata]Toutefois, si un Capitaine est retiré de votre feuille d'équipe, vous pouvez nommer un nouveau Capitaine lors de la Séquence d'Avant Match de votre prochaine Rencontre de Ligue.[/errata]", ""),
    ], "faq-2026-11-errata-capitaine", "errata"),
    "competences/projection": ([
        ("[faq]Cette Compétence ne peut pas être utilisée durant une [wiki=actions-de-blitz]Action de Blitz[/wiki].[/faq]",
         "Pendant une [wiki=actions-de-blitz]Action de Blitz[/wiki], cette Compétence ne permet pas de choisir la case où la cible est Repoussée (on effectue un Blocage, on ne l'annonce pas), mais elle empêche quand même la cible d'utiliser [wiki=glissade-controlee]Glissade Contrôlée[/wiki]."),
    ], "faq-2026-11-projection-pendant-un-blitz", "faq"),
    "competences/bagarreur": ([
        ("[faq]Cette Compétence ne peut pas être utilisée durant une [wiki=actions-de-blitz]Action de Blitz[/wiki].[/faq]",
         "Cette Compétence ne peut pas être utilisée durant une [wiki=actions-de-blitz]Action de Blitz[/wiki] : elle prend effet à l'annonce d'une Action de Blocage, alors que lors d'un Blitz on annonce une Action de Blitz et on effectue une Action de Blocage dans son cadre."),
    ], "faq-2026-11-bagarreur-pendant-un-blitz", "faq"),
    "regles/acheter-des-coups-de-pouce": ([
        ("[errata]25 000 pièces d'or[/errata]", "25 000 pièces d'or"),
    ], "faq-2026-11-errata-cout-des-prieres-a-nuffle", "errata"),
}
# Le livre disait « 10 000 pièces d'or » : le texte a déjà été corrigé, l'historique doit montrer l'ancien chiffre
BEFORE_OVERRIDE = {("regles/acheter-des-coups-de-pouce", 0): "10 000 pièces d'or"}

# Fiche : [(champ, avant, après), …], fiche de la FAQ
DATA_CHANGES = {
    "coups-de-pouce/prieres-a-nuffle": ([("Coût", "10 000 po", "25 000 po")], "faq-2026-11-errata-cout-des-prieres-a-nuffle"),
    "joueurs/nains-roule-mort-gros-bras": ([("Coût", "170 000 po", "120 000 po")], "faq-2026-11-errata-cout-du-roule-mort"),
    "joueurs/orques-bloqueur-kosto": ([("Accès principal", "F, G", "F"), ("Accès secondaire", "A, S", "A, G, S")], "faq-2026-11-errata-bloqueur-kosto-orques"),
    "joueurs/bretonniens-receveur-chevalier": ([("Compétences", "Intrépide, Nerfs d'Acier, Réception", "Frappe-et-court, Intrépide, Nerfs d'Acier, Réception"), ("Coût", "85 000 po", "90 000 po")], "faq-2026-11-errata-receveur-chevalier-bretonnien"),
    "joueurs/bretonniens-chevalier-du-graal": ([("Coût", "95 000 po", "100 000 po"), ("Force", "3", "4")], "faq-2026-11-errata-chevalier-du-graal"),
}

# Notes devenues fausses (ajoutées avant que le texte final soit appliqué)
OUTDATED_NOTE = re.compile(r"La FAQ de novembre 2026 \(en anglais seulement\) remplace [^\n]*\n*")


def split(text):
    head, rest = text.split("\n---\n", 1)
    parts = re.split(r"^(=== [a-z]+ ===)$", rest, flags=re.M)
    sections = {"texte": parts[0]}
    for i in range(1, len(parts), 2):
        sections[parts[i][4:-4]] = parts[i + 1]
    return head + "\n---\n", sections


def join(head, sections):
    out = head + sections["texte"].rstrip("\n") + "\n"
    for key in ("traduction", "notes", "conseils", "historique"):
        if sections.get(key, "").strip():
            out += f"\n=== {key} ===\n" + sections[key].strip("\n") + "\n"
    return out


def plain(text):
    return re.sub(r"\[/?(faq|errata)(=[^\]]*)?\]", "", text).strip()


def add_history(sections, title, block):
    history = sections.get("historique", "")
    if title in history:
        return False
    sections["historique"] = (block + "\n\n" + history.strip()).strip() + "\n"
    return True


def main():
    changed = 0
    for page, (pairs, faq, kind) in TEXT_CHANGES.items():
        path = Path(f"content/{page}.txt")
        head, sections = split(path.read_text(encoding="utf-8"))
        rows = []
        for index, (before, after) in enumerate(pairs):
            marked = f"[{kind}={NOV}]{after}[/{kind}]" if after else ""
            if marked and marked in sections["texte"]:
                pass
            elif before in sections["texte"]:
                sections["texte"] = sections["texte"].replace(before, marked, 1)
            if after or before:
                rows.append((BEFORE_OVERRIDE.get((page, index), plain(before)), plain(after) or "(phrase déplacée dans le paragraphe précédent)"))
        sections["notes"] = OUTDATED_NOTE.sub("", sections.get("notes", ""))
        table = "[table]\n[tr][th]Avant (livre, à jour de la FAQ de mai 2026)[/th][th]Après (traduction non officielle)[/th][/tr]\n" + "\n".join(
            f"[tr][td]{b}[/td][td]{a}[/td][/tr]" for b, a in rows) + "\n[/table]"
        block = f"[b]{NOV_TITLE}[/b]\n{'Errata' if kind == 'errata' else 'Réponse de la FAQ modifiée'} : [wiki={faq}]fiche de la FAQ, texte anglais d'origine[/wiki].\n\n{table}"
        add_history(sections, NOV_TITLE, block)
        new = join(head, sections)
        if new != path.read_text(encoding="utf-8"):
            path.write_text(new, encoding="utf-8", newline="\n")
            changed += 1
    for page, (rows, faq) in DATA_CHANGES.items():
        path = Path(f"content/{page}.txt")
        head, sections = split(path.read_text(encoding="utf-8"))
        table = "[table]\n[tr][th]Champ[/th][th]Avant (livre)[/th][th]Après (errata)[/th][/tr]\n" + "\n".join(
            f"[tr][td]{f}[/td][td]{b}[/td][td]{a}[/td][/tr]" for f, b, a in rows) + "\n[/table]"
        block = f"[b]{NOV_TITLE}[/b]\nErrata : [wiki={faq}]fiche de la FAQ, texte anglais d'origine[/wiki].\n\n{table}"
        if add_history(sections, NOV_TITLE, block):
            changed += 1
        path.write_text(join(head, sections), encoding="utf-8", newline="\n")
    # FAQ de mai 2026 : passages déjà intégrés au livre
    for path in sorted(Path("content").glob("*/*.txt")):
        if path.parent.name in ("faq", "naf"):
            continue
        head, sections = split(path.read_text(encoding="utf-8"))
        marks = re.findall(r"\[(faq|errata)\]([\s\S]*?)\[/\1\]", sections["texte"])
        if not marks:
            continue
        items = "\n".join(f"[*]{'Errata (règle corrigée)' if k == 'errata' else 'Commentaire de conception'} : « {re.sub(r'\s+', ' ', v).strip()} »" for k, v in marks)
        block = f"[b]{MAY_TITLE}[/b]\nPassages ajoutés ou corrigés par cette FAQ, signalés dans le texte (le livre ne donne pas le texte d'avant) :\n[list]\n{items}\n[/list]"
        history = sections.get("historique", "")
        if MAY_TITLE in history:
            continue
        sections["historique"] = (history.strip() + "\n\n" + block).strip() + "\n"
        path.write_text(join(head, sections), encoding="utf-8", newline="\n")
        changed += 1
    print(f"{changed} fiches mises à jour")


main()
