"""
Recommandations NAF pour BB2025 (carte 229) : une fiche par ligne des tableaux de la page
https://www.thenaf.net/naf-recommendations-and-clarifications-for-bb2025/ , texte anglais d'origine recopié mot pour
mot (texte officiel), traduction française signalée comme non officielle, et les règles qu'elle précise (CLARIFIES).

  python -I scripts/naf-from-site.py <naf.json>        (depuis apps/wiki)

<naf.json> : les lignes des tableaux de la page, extraites de son HTML (Catégorie, Pages, Type, Texte). Le script ne
télécharge rien. Une fiche déjà présente est réécrite (texte, traduction, champs) ; ses notes sont gardées.
"""
import json
import re
import sys
from pathlib import Path

PAGE = "https://www.thenaf.net/naf-recommendations-and-clarifications-for-bb2025/"
TYPES = {"❓": "FAQ", "⚠️": "Errata", "🛠️": "Décision NAF", "🔁": "Changement depuis BB2020"}
TYPES_EN = {"❓": "FAQ", "⚠️": "Errata", "🛠️": "NAF Ruling", "🔁": "Change"}
SECTIONS = [
    ("generales", "Règles générales", "3. General items", "9 décembre 2026"),
    ("competences", "Compétences", "4. Skills", "9 décembre 2026"),
    ("star-players", "Star Players", "5. Star Player Abilities (Best of)", "9 décembre 2026"),
    ("sevens", "Sevens", "6. BB2025 Sevens", "26 septembre 2026"),
]

# Catégorie anglaise -> (nom français, pages du wiki précisées)
NAMES = {
    "Apothecary": ("Apothicaire", ["armure-et-blessures", "apothicaire-ambulant"]),
    "Blitz Action": ("Action de Blitz", ["actions-de-blitz"]),
    "Bribes": ("Pots-de-vin", ["pot-de-vin", "actions-d-agression"]),
    "Catching the Ball": ("Réceptionner le ballon", ["actions-de-passe"]),
    "Distracted": ("Déconcentré", ["etat-des-joueurs"]),
    "Fouling": ("Agression", ["actions-d-agression"]),
    "Jumping over Players": ("Sauter par-dessus des joueurs", ["actions-de-mouvement"]),
    "Kick-off: Charge": ("Coup d'envoi : Charge", ["charge"]),
    "Kick-off: Cheering fans": ("Coup d'envoi : Fans en folie", ["fans-en-folie"]),
    "Kick-off: Dodgy Snack": ("Coup d'envoi : En-cas suspect", ["en-cas-suspect"]),
    "Mascot": ("Mascotte d'équipe", ["mascotte-d-equipe"]),
    "Modifying Dice Rolls": ("Modifier les jets de dés", ["principes-generaux"]),
    "Pass hitting ground": ("Passe qui touche le sol", ["actions-de-passe"]),
    "Passing Test": ("Test de Capacité de Passe", ["actions-de-passe"]),
    "Prayers to Nuffle": ("Prières à Nuffle", ["prieres-a-nuffle"]),
    "Rushing": ("Foncer", ["actions-de-mouvement"]),
    "Secure the Ball": ("Sécurisation du Ballon", ["actions-de-securisation-du-ballon"]),
    "Special Actions": ("Actions spéciales", ["traits"]),
    "Stalling": ("Temporiser", ["touchdown"]),
    "Standing Up": ("Se relever", ["actions-de-mouvement"]),
    "Star Players": ("Star Players", ["les-star-players", "star-players"]),
    "Take Backs": ("Revenir sur un mouvement", ["principes-generaux"]),
    "Team Captain": ("Capitaine", ["capitaine"]),
    "Throw-ins": ("Renvoi", ["actions-de-passe"]),
    "Throw Team-mate": ("Lancer de Coéquipier", ["actions-de-lancer-de-coequipier"]),
    "Too many players": ("Trop de joueurs", ["le-debut-d-une-phase"]),
    "Turnovers": ("Turnover", ["principes-generaux"]),
    "Unstunning": ("Fin de l'état Sonné", ["etat-des-joueurs"]),
    "Always Hungry": ("Toujours Affamé", ["toujours-affame"]),
    "Animal Savagery": ("Sauvagerie Animale", ["sauvagerie-animale"]),
    "Arm Bar": ("Clé de Bras", ["cle-de-bras"]),
    "Ball & Chain": ("Chaîne et Boulet", ["chaines-et-boulet"]),
    "Big Hand": ("Main Démesurée", ["main-demesuree"]),
    "Bombardier": ("Bombardier", ["bombardier"]),
    "Brawler": ("Bagarreur", ["bagarreur"]),
    "Break Tackle": ("Esquive en Force", ["esquive-en-force"]),
    "Bullseye": ("Dans le Mille", ["dans-le-mille"]),
    "Chainsaw": ("Tronçonneuse", ["tronconneuse"]),
    "Claws": ("Griffes", ["griffes"]),
    "Dauntless": ("Intrépide", ["intrepide"]),
    "Diving Catch": ("Réception Plongeante", ["reception-plongeante"]),
    "Diving Tackle": ("Tacle Plongeant", ["tacle-plongeant"]),
    "Dodge": ("Esquive", ["esquive"]),
    "Dump Off": ("Délestage", ["delestage"]),
    "Eye Gouge": ("Fourchette", ["fourchette"]),
    "Fumblerooski": ("Fumblerooski", ["fumblerooski"]),
    "Foul Appearance": ("Répulsion", ["repulsion"]),
    "Grab": ("Projection", ["projection"]),
    "Hit and Run": ("Frappe-et-court", ["frappe-et-court"]),
    "Juggernaut": ("Juggernaut", ["juggernaut"]),
    "Jump Up": ("Rétablissement", ["retablissement"]),
    "Kick": ("Frappe Précise", ["frappe-precise"]),
    "Leader": ("Chef", ["chef"]),
    "Lone Fouler": ("Agresseur Solitaire", ["agresseur-solitaire"]),
    "Mighty Blow": ("Châtaigne", ["chataigne"]),
    "Multiple Block": ("Blocage Multiple", ["blocage-multiple"]),
    "Pile Driver": ("Marteau-pilon", ["marteau-pilon"]),
    "Pogo": ("Monté sur Ressort", ["monte-sur-ressort"]),
    "Pro": ("Pro", ["pro"]),
    "Projectile Vomit": ("Gerbe de Vomi", ["gerbe-de-vomi"]),
    "Punt": ("Dégagement", ["degagement"]),
    "Regeneration": ("Régénération", ["regeneration"]),
    "Safe Pair of Hands": ("Libération Contrôlée", ["liberation-controlee"]),
    "Shadowing": ("Poursuite", ["poursuite"]),
    "Stand Firm": ("Stabilité", ["stabilite"]),
    "Steady Footing": ("Appuis Sûrs", ["appuis-surs"]),
    "Strip Ball": ("Arracher le Ballon", ["arracher-le-ballon"]),
    "Strong Arm": ("Bras Musclé", ["bras-muscle"]),
    "Stunty": ("Minus", ["minus"]),
    "Swoop": ("Piqué", ["pique"]),
    "Take Root": ("Prendre Racine", ["prendre-racine"]),
    "Tentacles": ("Tentacules", ["tentacules"]),
    "Deeproot Strongbranch": ("Deeproot Strongbranch", ["deeproot-strongbranch"]),
    "Dribl and Drull": ("Dribl et Drull", ["dribl", "drull"]),
    "Grak and Crumbleberry": ("Grak et Crumbleberry", ["grak", "crumbleberry"]),
    "Grim Ironjaw’s Skills": ("Compétences de Grim Croc d'Acier", ["grim-croc-d-acier"]),
    "Puggy Baconbreath": ("Puggy Baconbreath", ["puggy-baconbreath"]),
    "Ripper Bolgrot": ("Ripper Bolgrot", ["bolgrot-l-ecrabouilleur-ripper"]),
    "Scylla Anfingrim": ("Scyla Anfingrimm", ["scyla-anfingrimm"]),
    "Insignificant": ("Insignifiant", ["insignifiant"]),
    "Journeymen": ("Journaliers", ["jeu-en-ligue"]),
    "Kick-off": ("Coup d'envoi", ["le-debut-d-une-phase"]),
    "Leader & Pro": ("Chef et Pro", ["chef", "pro"]),
    "On the Ball": ("Sur le Ballon", ["sur-le-ballon"]),
    "Swarming": ("Déferlement", ["deferlement"]),
    "Veteran": ("Vétéran", []),
}
# Sevens : mêmes noms qu'ailleurs, mais la règle visée est parfois une autre
SEVENS_NAMES = {"Apothecary": ("Apothicaire (Sevens)", ["sevens-jouer-un-match", "armure-et-blessures"]), "Kick": ("Frappe Précise (Sevens)", ["frappe-precise", "sevens-jouer-un-match"]),
                "Stalling": ("Temporiser (Sevens)", ["sevens-jouer-un-match", "touchdown"]), "Team Captain": ("Capitaine (Sevens)", ["capitaine", "sevens-recruter-une-equipe"]),
                "Insignificant": ("Insignifiant", ["insignifiant", "sevens-recruter-une-equipe"]), "Journeymen": ("Journaliers", ["sevens-jeu-en-ligue"]),
                "Kick-off": ("Coup d'envoi", ["sevens-jouer-un-match"]), "Leader & Pro": ("Chef et Pro", ["chef", "pro", "sevens-jeu-egal"]),
                "On the Ball": ("Sur le Ballon", ["sur-le-ballon", "sevens-jouer-un-match"]), "Swarming": ("Déferlement", ["deferlement", "sevens-jouer-un-match"]),
                "Veteran": ("Vétéran", ["sevens-jouer-un-match"])}

# Traduction française non officielle, dans l'ordre des lignes de la page (sans les lignes d'en-tête)
FR = [
    # 3. General items
    "Les Apothicaires peuvent être utilisés sur n'importe quel joueur, y compris les Star Players.",
    "La cible annoncée doit être à portée.",
    "Plusieurs Pots-de-vin peuvent être utilisés pour une même Expulsion.",
    "Les Pots-de-vin peuvent être utilisés après avoir obtenu un 1 en Contestant la Décision.",
    "Aucun modificateur de -1 ne s'applique quand on réceptionne le coup d'envoi ou une passe imprécise.",
    "À l'activation, l'état Déconcentré est retiré avant d'annoncer une action.",
    "Les soutiens défensifs ne sont pas facultatifs. Tout soutien offensif non utilisé doit être annoncé avant le jet.",
    "Un joueur qui rate un Foncer en sautant tombe dans la case d'où il a Sauté.",
    "Sauter n'est pas limité à une fois par activation.",
    "Les relances d'équipe et les compétences peuvent être utilisées comme lors d'un tour d'équipe normal.",
    "Le bonus peut passer à la phase suivante pour le Coach qui reçoit.",
    "Les joueurs avec une Arme Secrète qui sont retirés du terrain sont considérés comme n'ayant pas pris part à la phase.",
    "Si une relance de Mascotte est gratuite (quel que soit le résultat) grâce au Capitaine, le jet de 4+ doit être refait la prochaine fois que la relance de Mascotte est utilisée.",
    "La Mascotte n'est pas affectée par le Chef Cuistot Halfling.",
    "Les dés peuvent être modifiés en dessous de 1 ou au-dessus de 6.",
    "Un ballon passé qui touche le sol ne cause un Turnover que si aucun joueur de l'équipe active ne finit en possession du ballon.",
    "Si le Test de Capacité de Passe donne moins de 1 après modificateurs, ou un 1 naturel, la Passe est une Maladresse.",
    "Si une Prière donnerait à un joueur tiré au hasard une compétence qu'il a déjà (ex. Châtaigne ou Solitaire) ou qu'il ne peut pas utiliser (ex. pas d'accès principal), il ne se passe rien et aucun autre joueur n'est choisi.",
    "On ne peut Foncer qu'après le mouvement normal.",
    "Le modificateur de -1 de l'Averse s'applique à la Sécurisation du Ballon.",
    "Les adversaires Debout sont pris en compte au moment où l'Action est annoncée.",
    "Les joueurs À Terre peuvent annoncer les Actions Spéciales permises par des Traits (ex. Tronçonneuse, Lancer de Coéquipier, Regard Hypnotique) comme par des Compétences.",
    "Les Actions Spéciales qui remplacent le Blocage d'une Action de Blitz coûtent quand même du mouvement.",
    "Le jet d'Intervention du Public ne peut pas être relancé.",
    "Les modificateurs (ex. de l'En-cas suspect) sont ignorés pour savoir si un joueur de M 2 ou moins doit obtenir 4+ pour se relever.",
    "Les Star Players comptent dans le minimum de 11 joueurs.",
    "Les deux équipes peuvent engager le même Star Player.",
    "On peut revenir sur le dernier mouvement si aucun dé n'a été jeté.",
    "Les Star Players ne peuvent pas être désignés comme Capitaine.",
    "Le Capitaine ne peut pas utiliser Pro pour relancer le jet de Capitaine.",
    "La case où se trouvait le ballon en dernier compte comme la case 1.",
    "Un ballon renvoyé par le public Rebondit.",
    "On peut faire une Action de Passe et une Action de Lancer de Coéquipier pendant le même tour.",
    "L'adversaire choisit les joueurs (hors porteur du ballon et Star Players) envoyés en Réserve.",
    "Un ballon réceptionné par un adversaire après une Transmission ratée est un Turnover.",
    "Un joueur Sonné qui est de nouveau Sonné ne se retourne pas à la fin de ce tour.",
    # 4. Skills
    "Ce n'est un Turnover que si le joueur mangé portait le ballon.",
    "Quand il se défoule, le joueur peut effectuer l'action annoncée.",
    "Quand il se défoule, Châtaigne doit être utilisée sur le Jet d'Armure.",
    "Clé de Bras s'applique aux joueurs ayant Monté sur Ressort.",
    "Le joueur ne Suit que si la cible est Repoussée (annulé par Stabilité).",
    "L'état Croqué n'empêche pas le joueur avec Chaîne et Boulet de se déplacer.",
    "Sortir du terrain cause un Turnover. Le joueur n'est pas automatiquement K.-O.",
    "Main Démesurée fonctionne avec l'Action de Sécurisation du Ballon.",
    "Toutes les compétences applicables à la résolution d'une Action de Passe (ex. Réception) s'appliquent à l'action Lancer une Bombe, sauf Sur le Ballon.",
    "Les bombes explosent dès qu'elles touchent le sol, un joueur À Terre ou Sonné, ou qu'elles atterrissent dans le public. Elles ne rebondissent jamais.",
    "Plaquer des coéquipiers avec l'explosion cause un Turnover.",
    "Bagarreur ne peut être utilisé qu'une fois par activation, et pas lors d'une Action de Blitz.",
    "Bagarreur ne peut pas être utilisé avec Pro pour relancer deux dés d'un même lot.",
    "Esquive en Force peut être utilisée après le jet d'Esquive, avant Tacle Plongeant.",
    "Un joueur qui n'a ni le Trait Lancer de Coéquipier ni le Trait Botter de Coéquipier ne peut pas avoir cette compétence.",
    "Châtaigne peut s'appliquer au jet d'Armure ou de Blessure quand on bloque un joueur avec Tronçonneuse, en plus du modificateur de +3.",
    "Aucun modificateur de +3 ne s'applique lors d'un Blocage raté contre un joueur avec Tronçonneuse.",
    "Griffes peut être utilisée pendant le tour de l'adversaire.",
    "Intrépide est résolu avant les modificateurs comme, par exemple, Cornes.",
    "Le modificateur de +1 s'applique si le joueur est dans la case ciblée.",
    "Si plusieurs joueurs peuvent réceptionner le ballon, avec ou sans Réception Plongeante, le Coach actif choisit en premier parmi ses joueurs éligibles ; si aucun ne tente la réception, le Coach adverse choisit parmi les siens. Une réception ratée rebondit depuis la case de ce joueur.",
    "Tacle Plongeant est utilisé après la décision de relancer l'Esquive et après tous les modificateurs.",
    "Tacle Plongeant se déclenche quand un joueur quitte la Zone de Tacle, pas la case.",
    "Les joueurs Déconcentrés ne peuvent pas utiliser Esquive contre le résultat Trébuche.",
    "L'utilisation d'Esquive est facultative quand on est bloqué.",
    "Prend effet quand le Blocage est effectué, pas quand il est annoncé.",
    "Peut être utilisée avec toute Action Spéciale qui cible le joueur (c'est-à-dire pas Lancer une Bombe ou Lancer de Coéquipier, qui ciblent une case).",
    "Quand on Repousse en chaîne un joueur B ayant Fourchette sur un troisième joueur C, Fourchette ne s'applique pas au joueur C.",
    "Les soutiens d'une Agression sont aussi affectés par Fourchette.",
    "La compétence ne peut être utilisée qu'au moment où la case est libérée.",
    "Prend effet quand un blocage est effectué, pas quand il est annoncé.",
    "Peut être utilisée avec toute Action Spéciale qui cible le joueur (c'est-à-dire pas Lancer une Bombe ou Lancer de Coéquipier, qui ciblent une case).",
    "Seule la cible directe du Blocage ne peut pas utiliser Glissade Contrôlée.",
    "Ne peut pas être utilisée lors d'une Action de Blitz pour choisir une case cible, mais annule quand même Glissade Contrôlée.",
    "Frappe-et-court peut être utilisée avec Poignard lors d'une Action de Blitz. L'activation prend quand même fin.",
    "Frappe-et-court ne peut pas être utilisée pendant le tour de l'adversaire.",
    "Un adversaire Repoussé en chaîne ne peut pas utiliser Stabilité.",
    "Le Blocage de Rétablissement ne peut pas être remplacé par une Action Spéciale.",
    "Le joueur qui engage peut être sur la Ligne d'Engagement avec moins de 4 joueurs.",
    "Le choix entre un D3 et un D6 se fait après le jet.",
    "On ne gagne la relance que si un joueur avec Chef est aligné au début d'une mi-temps.",
    "La relance est utilisable dès qu'un joueur avec Chef est sur le terrain (y compris de retour de K.-O. ou après un Apothicaire ou une Régénération réussis).",
    "Le Capitaine peut être utilisé avec les relances de Chef.",
    "Le joueur n'est pas Expulsé pour un double qui est ensuite relancé.",
    "Châtaigne peut être utilisée pendant le tour de l'adversaire.",
    "Blocage Multiple ne peut pas être utilisé avec des Actions Spéciales.",
    "Les cibles de Blocage Multiple se soutiennent mutuellement.",
    "Marteau-pilon ne compte pas dans la limite d'Agressions par tour.",
    "Marteau-pilon peut être utilisé pendant le tour de l'adversaire sur un Blocage raté.",
    "Monté sur Ressort n'est pas limité à une fois par activation.",
    "Pro ne peut pas être utilisé avec Bagarreur pour relancer deux dés d'un même lot.",
    "Briser sa propre armure ne cause un Turnover que si le joueur porte le ballon.",
    "Ce n'est pas une Action de Passe : pas d'Interception, ni d'usage des compétences qui s'y rapportent.",
    "Les relances d'équipe peuvent être utilisées pour relancer la direction ou la distance.",
    "Le jet de Régénération a lieu avant l'utilisation d'un Apothicaire.",
    "Les relances d'équipe peuvent être utilisées pour la Régénération pendant votre propre tour.",
    "Ne peut pas être utilisée quand le joueur est Plaqué par un joueur ayant Arracher le Ballon.",
    "A lieu immédiatement après la résolution d'un jet d'Esquive.",
    "Stabilité empêche l'utilisation de Fourchette et d'Arracher le Ballon.",
    "La décision de Suivre se prend avant de jeter tout autre dé.",
    "Ne peut être utilisée que pendant l'activation du joueur.",
    "Aucun touchdown n'est marqué si le porteur du ballon est repoussé dans la Zone d'En-but.",
    "Un joueur qui n'a ni le Trait Lancer de Coéquipier ni le Trait Botter de Coéquipier ne peut pas avoir cette compétence.",
    "Les modificateurs d'Esquive sont ignorés aussi avec les Armes Secrètes et Piqué.",
    "Les relances d'équipe peuvent être utilisées pour relancer la direction ou la distance.",
    "Le jet n'est requis que si le joueur est Debout.",
    "S'utilise quand l'adversaire tente d'Esquiver, de Sauter ou de Bondir.",
    # 5. Star Player Abilities
    "Quand ils Rebondissent sur une case occupée, ils font quand même un atterrissage raté.",
    "Le modificateur de +1 s'applique au jet de Blessure.",
    "Si Grak tombe en portant Crumbleberry, ou finit son activation sans case libre autour de lui, Crumbleberry Rebondit depuis la case de Grak (comme un Lancer de Coéquipier raté).",
    "Ramasser Crumbleberry quand il porte le ballon n'est pas un Turnover.",
    "Grim ne peut utiliser que Blocage Multiple ou Frénésie lors d'un même Blocage.",
    "Ceci ne s'applique qu'à ses propres jets de dés, pas à tous les jets.",
    "Ceci ne s'applique qu'à ses propres jets de dés, pas à tous les jets.",
    "Quand cela se déclenche, Scyla fait 4 Blocages au total (deux fois Frénésie).",
    # 6. Sevens
    "Un Apothicaire peut être utilisé une fois par match quand un joueur est mis K.-O. (le joueur est Sonné à la place et reste sur le terrain ; un joueur qui n'est pas sur le terrain quand il est mis K.-O. est placé dans le Box des Réserves) ou subit une Élimination (jetez un D6 : sur 4+, le joueur se rétablit et est placé dans le Box des Réserves ; sur 1-3, le résultat est maintenu).",
    "Le Trait Insignifiant est ignoré pour établir la liste de draft d'une équipe de Sevens.",
    "Les Journaliers ont Solitaire (5+) en Jeu Égal comme en Jeu en Ligue.",
    "Un joueur avec Frappe Précise jette 2D6, garde le plus faible, puis décide de l'interpréter comme un D6 ou un D3.",
    "Le Coach qui engage doit désigner une case cible dans la zone entre la Zone d'En-but de l'équipe qui reçoit et la Ligne d'Engagement, pas dans le No Man's Land.",
    "Chef et Pro peuvent être achetés avec des Points de Compétence en Jeu Égal.",
    "Un joueur qui utilise Sur le Ballon pendant la séquence de début de phase ne peut pas entrer dans le No Man's Land.",
    "Temporiser s'applique comme dans les règles de base. À la fin de l'activation d'un joueur qui Temporise, jetez un D6 ; si le résultat est supérieur ou égal au numéro du tour en cours de l'équipe, le joueur est Plaqué et un Turnover s'ensuit. Les numéros de tour ne sont pas ajustés pour la mi-temps de six tours. Un organisateur peut y renoncer selon les Règlements NAF 4.3.7(c), ce qui doit être écrit explicitement dans le règlement.",
    "Déferlement peut faire passer une équipe au-dessus de sept joueurs sur le terrain.",
    "La règle spéciale d'équipe Capitaine s'applique en Sevens comme dans les règles de base. Le joueur désigné gagne Pro comme compétence de départ ; la restriction de ligue sur Pro ne s'applique pas. Le Capitaine peut aussi être le Vétéran de l'équipe. Le D6 du Capitaine s'applique normalement à chaque Relance d'Équipe utilisée. La capacité Vétéran n'est pas une Relance d'Équipe : elle ne déclenche pas le D6 du Capitaine, ne compte pas comme la Relance d'Équipe du tour, et ne peut pas être combinée avec Pro ni une autre relance sur les mêmes dés.",
    "Vétéran relance tout le lot de dés (ex. tous les dés de Blocage), pas un seul dé. La relance peut être déclenchée en choisissant un résultat de Blocage qui Plaquerait le Vétéran, même si un autre résultat est disponible.",
]


def slugify(text):
    import unicodedata
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", text.replace("'", "-")).strip("-")


def bold(text):
    return re.sub(r"\*\*(.+?)\*\*", r"[b]\1[/b]", re.sub(r"\*{4,}", "**", text))


def main():
    rows = json.load(open(sys.argv[1], encoding="utf-8"))["rows"]
    groups, current = [], None
    for row in rows:
        if len(row) == 4 and "Category" in row[0]:
            current = []
            groups.append(current)
        elif len(row) == 4 and current is not None:
            current.append(row)
    assert len(groups) == 4, len(groups)
    items = [(SECTIONS[i], row) for i, group in enumerate(groups) for row in group]
    assert len(items) == len(FR), (len(items), len(FR))
    existing = {p.stem for p in Path("content").glob("*/*.txt")}
    seen, written = {}, 0
    out_dir = Path("content/naf")
    out_dir.mkdir(exist_ok=True)
    for index, ((section_id, section_label, section_en, date), row) in enumerate(items):
        category, pages, symbol, ruling = (cell.strip() for cell in row)
        plain_category = re.sub(r"\*+", "", category).strip()
        name, clarifies = (SEVENS_NAMES if section_id == "sevens" else {}).get(plain_category) or NAMES[plain_category]
        key = (section_id, name)
        seen[key] = seen.get(key, 0) + 1
        count = sum(1 for (s, c) in items if s[0] == section_id and ((SEVENS_NAMES if section_id == "sevens" else {}).get(re.sub(r"\*+", "", c[0]).strip()) or NAMES[re.sub(r"\*+", "", c[0]).strip()])[0] == name)
        title = f"NAF – {name}" + (f" ({seen[key]})" if count > 1 else "")
        slug = "naf-" + ("sevens-" if section_id == "sevens" and "Sevens" not in name else "") + slugify(name) + (f"-{seen[key]}" if count > 1 else "")
        changed = "**" in ruling
        official = (
            f"[b]{plain_category}[/b] — Page(s): {re.sub(r'[*]+', '', pages)} — {TYPES_EN.get(symbol, symbol)}\n\n{bold(ruling)}"
        )
        translation = FR[index] + ("\n\n[i]En gras sur la page de la NAF : changement depuis la version d'août 2026.[/i]" if changed else "")
        fields = {
            "nafKind": TYPES.get(symbol, symbol), "nafSection": section_label, "bookPages": re.sub(r"[*]+", "", pages),
            "nafDate": date, "clarifies": [s for s in clarifies if s in existing],
        }
        header = ["---", "type: NAF", f"title: {title}", f"sortKey: {index + 1}", "sourceKind: NAF",
                  f"sourceRef: {PAGE} — {section_en}", "fields: " + json.dumps(fields, ensure_ascii=False), "---"]
        path = out_dir / f"{slug}.txt"
        notes = ""
        if path.exists():
            old = path.read_text(encoding="utf-8")
            if "=== notes ===" in old:
                notes = "\n=== notes ===" + old.split("=== notes ===", 1)[1].rstrip("\n")
        path.write_text("\n".join(header) + "\n" + official + "\n\n=== traduction ===\n" + translation + "\n" + notes + ("\n" if notes else ""), encoding="utf-8", newline="\n")
        written += 1
    print(f"{written} recommandations NAF écrites dans content/naf/")


main()
