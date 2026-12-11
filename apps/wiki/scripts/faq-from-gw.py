"""
FAQ de Games Workshop (Designer's Commentary, carte 229) : une fiche par errata et par question-réponse, texte anglais
d'origine recopié mot pour mot (aucune version française n'est publiée), traduction française signalée comme non
officielle, statut par rapport à la FAQ précédente (déjà intégrée au livre) et règles précisées (CLARIFIES).

  python -I scripts/faq-from-gw.py <faq.json>        (depuis apps/wiki)

<faq.json> : les entrées du PDF découpées (`errata`, `qas`), dans l'ordre du document. Le PDF, en anglais seulement :
https://assets.warhammer-community.com/eng_09-12_blood_bowl_faq_errata_designers_commentary_nov26-98nwzpmdtj-rdvqbkuvbg.pdf
Le statut vient de la couleur du PDF : magenta = nouveau depuis la FAQ de mai 2026, bleu = réponse modifiée.
"""
import json
import re
import sys
from pathlib import Path

PDF = "https://assets.warhammer-community.com/eng_09-12_blood_bowl_faq_errata_designers_commentary_nov26-98nwzpmdtj-rdvqbkuvbg.pdf"
DATE = "novembre 2026 (publiée le 9 décembre 2026)"
NEW, CHANGED, OLD = "Nouveau en novembre 2026", "Réponse modifiée en novembre 2026", "Déjà dans la FAQ de mai 2026"

# Errata, dans l'ordre du PDF : (statut, titre français, pages précisées, traduction non officielle)
ERRATA = [
    (OLD, "Modifier les jets de dés", ["principes-generaux"], "Page 33 – Modifier les jets de dés. Remplacer le deuxième paragraphe par : « Le résultat d'un D6 ne peut jamais être modifié au-dessus de 6, quels que soient les modificateurs. »\n\nNote des concepteurs : ce changement permet de modifier un résultat en dessous de 1 – par exemple, obtenir un 2 sur un Test d'Agilité pour une Esquive vers quatre Zones de Tacle, avec un modificateur de -4, donne un résultat final de -2."),
    (OLD, "Le Turnover", ["principes-generaux"], "Page 35 – Le Turnover. Remplacer le huitième point par : « Un joueur de l'équipe inactive finit en possession du ballon après une Action de Passe ou de Transmission tentée, ou en Interceptant le ballon avec succès. »"),
    (NEW, "Maladresse sur Passe", ["actions-de-passe"], "Page 71 – Maladresse sur Passe. Remplacer le paragraphe par : « Si le Test de Capacité de Passe donne moins de 1 après modificateurs, ou si le jet est un 1 naturel, c'est une Maladresse sur Passe. Le ballon tombe et Rebondit depuis la case du lanceur, et un Turnover s'ensuit. »"),
    (OLD, "Traits et Actions Spéciales à Terre", ["traits"], "Page 122 – Traits ! Ajouter à la fin du deuxième paragraphe : « Si un Trait Actif permet à un joueur d'annoncer une Action Spéciale, il peut l'annoncer même À Terre, à condition que l'Action Spéciale lui permette d'abord de faire une Action de Mouvement gratuite pour l'utiliser. »\n\nNote des concepteurs : ce changement précise que des joueurs À Terre peuvent utiliser des Actions Spéciales comme Dégagement ou Regard Hypnotique."),
    (OLD, "Chaîne et Boulet et état Croqué", ["chaines-et-boulet"], "Page 124 – Chaîne et Boulet, troisième paragraphe. Ajouter à la fin : « Un joueur qui effectue une Action de Chaîne et Boulet ne peut pas être empêché de bouger par l'état Croqué. »"),
    (NEW, "Dans le Mille", ["dans-le-mille"], "Page 126 – Compétences et Traits – Dans le Mille. Remplacer le premier paragraphe par : « Quand ce joueur effectue une Action de Lancer de Coéquipier, il peut relancer jusqu'à une Déviation. De plus, si le lancer est un Lancer Superbe, le joueur lancé Dévie (2) au lieu de (3). »\n\nRemplacer le deuxième paragraphe par : « Un joueur qui n'a ni le Trait Lancer de Coéquipier ni le Trait Botter de Coéquipier ne peut pas avoir cette Compétence. »"),
    (NEW, "Appuis Sûrs", ["appuis-surs"], "Page 136 – Compétences et Traits – Appuis Sûrs. Remplacer la règle par : « Quand ce joueur devrait être Plaqué ou Chuter pendant son activation, jetez un D6. Sur un 6, il n'est pas Plaqué et ne Chute pas. Il peut alors continuer son activation normalement et aucun Turnover ne s'ensuit. »"),
    (NEW, "Bras Musclé", ["bras-muscle"], "Page 136 – Compétences et Traits – Bras Musclé. Remplacer le deuxième paragraphe par : « Un joueur qui n'a ni le Trait Lancer de Coéquipier ni le Trait Botter de Coéquipier ne peut pas avoir cette Compétence. »"),
    (NEW, "Coût des Prières à Nuffle", ["prieres-a-nuffle", "acheter-des-coups-de-pouce"], "Page 142 – Acheter des Coups de Pouce – 0-3 Prières à Nuffle. Le coût passe à 25 000 pièces d'or."),
    (NEW, "Coût du Roule-mort", ["nains", "nains-roule-mort-gros-bras"], "Page 167 – Équipes de Nains – Roule-mort. Le coût passe à 120 000."),
    (OLD, "Accès de l'Ogre (Humains, Noblesse Impériale, Alliance du Vieux Monde)", ["humains-ogre-gros-bras", "noblesse-imperiale-ogre-gros-bras", "alliance-du-vieux-monde-ogre-gros-bras"], "Pages 172, 173 et 180 – Équipes d'Humains, de la Noblesse Impériale et de l'Alliance du Vieux Monde – Ogre. Retirer Mutation (M) de ses Compétences Secondaires."),
    (OLD, "Aspirant Halfling (Alliance du Vieux Monde)", ["alliance-du-vieux-monde"], "Page 180 – Équipes de l'Alliance du Vieux Monde – Aspirant Halfling. La quantité passe à 0-3."),
    (OLD, "Homme-arbre de l'Altern (Alliance du Vieux Monde)", ["alliance-du-vieux-monde"], "Page 180 – Équipes de l'Alliance du Vieux Monde – Homme-arbre de l'Altern. Ajouter Solitaire (4+) à ses Compétences et Traits."),
    (OLD, "Trois-quarts Gobelin (Orques)", ["orques"], "Page 181 – Équipes d'Orques – Trois-quarts Gobelin. CP 3+ devient CP 4+."),
    (NEW, "Bloqueur Kosto (Orques)", ["orques", "orques-bloqueur-kosto"], "Page 181 – Équipes d'Orques – Bloqueur Kosto. Retirer Générales (G) de ses Compétences Principales et ajouter Générales (G) à ses Compétences Secondaires."),
    (NEW, "Capitaine", ["capitaine"], "Page 155 – Règles spéciales – Capitaine. Remplacer le deuxième paragraphe par : « Quand vous établissez la Liste d'Équipe de départ d'une équipe ayant cette règle spéciale, vous pouvez désigner n'importe quel joueur de votre liste de départ (sauf un Gros Bras) comme Capitaine. Le Capitaine gagne aussitôt la Compétence Pro sans augmenter son coût. Si le Capitaine quitte un jour votre Liste d'Équipe, vous pouvez en désigner un nouveau pendant la Séquence d'Avant-match de votre prochaine Rencontre de Ligue. »"),
    (NEW, "Receveur Chevalier Bretonnien", ["bretonniens", "bretonniens-receveur-chevalier"], "Page 162 – Équipes de Bretonniens – Receveur Chevalier. Ajouter la Compétence Frappe-et-court. Le coût passe à 90 000."),
    (NEW, "Chevalier du Graal", ["bretonniens", "bretonniens-chevalier-du-graal"], "Page 162 – Équipes de Bretonniens – Chevalier du Graal. La Force passe à 4 (le PDF écrit « Change ST from 4 » : erreur de rédaction, le passage à 4 est confirmé). Le coût passe à 100 000."),
    (OLD, "Ogre Renégat (Renégats du Chaos)", ["renegats-du-chaos-ogre-renegat-gros-bras"], "Page 165 – Équipes de Renégats du Chaos – Ogre. Solitaire (4+) devient Solitaire (3+). Ajouter la Compétence Châtaigne."),
    (OLD, "Coureur Nain", ["nains"], "Page 167 – Équipes de Nains – Coureur Nain. Ajouter Agilité (A) à ses Compétences Secondaires."),
]

# Questions-réponses, dans l'ordre du PDF : (statut, titre français, pages précisées, traduction non officielle)
QAS = [
    (OLD, "Déconcentré et annonce de l'action", ["etat-des-joueurs"], "Q : Dans quel ordre retire-t-on l'état Déconcentré et le joueur annonce-t-il son action ? Quel effet sur les Compétences permettant d'annoncer des Actions Spéciales ?\nR : L'ordre est le suivant : choisir le joueur à activer ; activer le joueur ; retirer l'état Déconcentré (p. 39) ; annoncer l'action du joueur. Comme l'état Déconcentré est retiré avant l'annonce de l'action, les Compétences et Traits Actifs peuvent être utilisés, et les Actions Spéciales correspondantes peuvent donc être annoncées."),
    (OLD, "Relances d'équipe pendant Charge !", ["charge"], "Q : Puis-je utiliser des Relances d'Équipe pendant l'Événement de Coup d'Envoi Charge ! ? (p. 48)\nR : Oui."),
    (OLD, "Ordre des compétences pendant une Esquive", ["actions-de-mouvement", "tentacules", "poursuite", "tacle-plongeant"], "Q : Quand un joueur Esquive hors d'une Zone de Tacle, dans quel ordre interviennent les Compétences adverses comme Tentacules, Poursuite, Tacle Plongeant ? (p. 55)\nR : L'ordre est le suivant : choisir la case où le joueur va Esquiver ; résoudre les Compétences Tentacules ; déplacer le joueur ; faire le jet d'Esquive, relances comprises ; un joueur adverse peut utiliser Tacle Plongeant ; si l'Esquive réussit, un jet de Poursuite peut être fait. Note : si un joueur utilise Tacle Plongeant, il occupe la case libérée par le joueur qui Esquive, ce qui empêche un autre joueur d'utiliser Poursuite."),
    (OLD, "Sauter plusieurs fois par tour", ["actions-de-mouvement"], "Q : Un joueur peut-il Sauter plusieurs fois dans un tour ? (p. 56)\nR : Oui."),
    (OLD, "Sécurisation du Ballon et adversaire qui s'approche", ["actions-de-securisation-du-ballon"], "Q : Si un joueur annonce une Action de Sécurisation du Ballon mais qu'un adversaire est à deux cases ou moins du ballon au moment de le ramasser (par exemple après s'être approché grâce à Poursuite), peut-il quand même finir l'action et ramasser le ballon ? (p. 59)\nR : Oui. Pour annoncer une Action de Sécurisation du Ballon, aucun adversaire ne doit être à deux cases ou moins du ballon. Une action est annoncée au début de l'activation du joueur (voir Annoncer et Effectuer, p. 52). Si un adversaire s'approche du ballon plus tard dans l'activation, l'action a déjà été annoncée et le joueur peut l'effectuer."),
    (OLD, "Modificateurs de ramassage et Sécurisation du Ballon", ["actions-de-securisation-du-ballon", "averse"], "Q : Les modificateurs qui s'appliquent au ramassage du ballon, comme l'Averse, s'appliquent-ils à une Action de Sécurisation du Ballon ? (p. 59)\nR : Oui. Le jet sert à ramasser un ballon, les modificateurs correspondants s'appliquent donc. Le -1 au ramassage dû à l'Averse s'applique au jet de Sécurisation du Ballon. Les modificateurs aux Tests d'Agilité ne s'appliquent pas, car le ramassage n'est pas un Test d'Agilité."),
    (OLD, "Action Spéciale à la place du Blocage d'un Blitz", ["actions-de-blitz"], "Q : Si un joueur annonce une Action de Blitz et remplace le Blocage par une Action Spéciale comme Poignard ou Attaque à la Tronçonneuse, l'Action Spéciale coûte-t-elle un point de Mouvement comme le Blocage ? (p. 64)\nR : Oui. Effectuer l'action coûte au joueur un point de Mouvement, comme d'habitude."),
    (OLD, "Engager un Apothicaire en cours de ligue", ["recruter-une-equipe"], "Q : Si je n'engage pas d'Apothicaire au début d'une ligue, puis-je en engager un plus tard ? (p. 90)\nR : Oui."),
    (OLD, "Tirer une Compétence au hasard", ["jeu-en-ligue", "competences"], "Q : Pouvez-vous préciser comment un joueur choisit une Compétence au hasard ? (p. 97)\nR : Le Coach suit cet ordre : choisir une catégorie de Compétences ; jeter un D6 – le résultat dit quelle moitié du tableau est utilisée ; jeter un second D6 – il détermine la Compétence ; refaire ces jets pour déterminer une seconde Compétence ; choisir l'une des deux Compétences pour le joueur. Si le joueur ne peut pas prendre une ou plusieurs des Compétences tirées, relancez ce résultat jusqu'à obtenir une Compétence qu'il peut prendre."),
    (OLD, "Renvoyer puis engager un joueur", ["jeu-en-ligue"], "Q : En suivant les étapes d'Engagement et de Renvoi des joueurs, si je renvoie un joueur d'un poste (comme un Danseur de Guerre), dois-je attendre après mon prochain match pour en engager un nouveau ? (p. 99)\nR : Oui. On engage les nouveaux joueurs avant de renvoyer les anciens, ce qui empêche d'engager un joueur de plus s'il dépassait temporairement la quantité maximale de ce type de joueur."),
    (OLD, "Compétences d'Élite en Jeu Égal", ["jeu-egal"], "Q : En Jeu Égal, chaque Compétence d'Élite peut-elle être prise au plus quatre fois, ou le total des Compétences d'Élite est-il limité à quatre ? (p. 112)\nR : La première réponse. En choisissant des Compétences supplémentaires, on peut prendre Blocage jusqu'à quatre fois, Esquive quatre fois, Châtaigne quatre fois, etc."),
    (OLD, "Toujours Affamé et Turnover", ["toujours-affame"], "Q : Si mon joueur avec le Trait Toujours Affamé mange un autre de mes joueurs, est-ce un Turnover ? (p. 123)\nR : Seulement si le joueur mangé était en possession du ballon."),
    (OLD, "Sauvagerie Animale : continuer l'activation", ["sauvagerie-animale"], "Q : Si un joueur avec Sauvagerie Animale se défoule après un résultat de 1-3, peut-il ensuite continuer son activation ?\nR : Oui. Tant qu'il ne devient pas Déconcentré (ce qui met fin à l'activation) et ne cause pas de Turnover, le joueur peut finir son activation."),
    (OLD, "Chaîne et Boulet contre Stabilité", ["chaines-et-boulet", "stabilite"], "Q : Que se passe-t-il si mon joueur avec Chaîne et Boulet tente d'entrer dans une case occupée par un joueur ayant Stabilité, et que ce joueur n'est pas Repoussé ? (p. 124, p. 136)\nR : Le joueur avec Chaîne et Boulet reste dans sa case de départ. Si son mouvement l'amène dans une case occupée, résolvez ce qui doit l'être (comme un Blocage dans ce cas), puis, si la case est toujours occupée, il reste où il est. Cela compte quand même comme une case de mouvement."),
    (OLD, "Chaîne et Boulet hors du terrain", ["chaines-et-boulet"], "Q : Que se passe-t-il si mon joueur avec Chaîne et Boulet sort du terrain ? (p. 124)\nR : Il est considéré comme Repoussé dans le Public. Les règles habituelles s'appliquent, y compris le Turnover."),
    (OLD, "Chaîne et Boulet Repoussé dans le Public", ["chaines-et-boulet"], "Q : Si mon joueur avec Chaîne et Boulet est Repoussé dans le Public et qu'on obtient le résultat Sonné, est-il K.-O. comme d'habitude ? (p. 124)\nR : Non. Cela ne s'applique que s'il est Plaqué ou Mis À Terre – dans ce cas, on suppose que le staff de l'équipe a déployé les filets à Fanatique pour arrêter le carnage plus tôt !"),
    (OLD, "Les bombes rebondissent-elles ?", ["bombardier"], "Q : Les Bombes rebondissent-elles ? (p. 125)\nR : Non. Quand elles atterrissent sur une case inoccupée, elles explosent."),
    (CHANGED, "Bagarreur pendant un Blitz", ["bagarreur", "actions-de-blitz"], "Q : Puis-je utiliser Bagarreur pendant un Blitz ? (p. 126)\nR : Non. Bagarreur prend effet à l'annonce d'une Action de Blocage. Pour un Blitz, on annonce une Action de Blitz et on effectue une Action de Blocage dans le cadre de celle-ci."),
    (OLD, "Bagarreur et plusieurs Blocages", ["bagarreur", "frenesie"], "Q : Si un joueur avec Bagarreur fait plusieurs Blocages dans un tour (par exemple avec Frénésie), puis-je utiliser la relance de Bagarreur plus d'une fois ? (p. 126)\nR : Non. La relance de Bagarreur ne peut être utilisée qu'une fois par activation. Avec Frénésie, ce peut être le premier ou le second Blocage."),
    (OLD, "Esquive d'un joueur Déconcentré", ["esquive", "etat-des-joueurs"], "Q : Un joueur Déconcentré peut-il utiliser Esquive contre un résultat Trébuche ? (p. 127)\nR : Non. Esquive est une Compétence Active, qui ne fonctionne pas quand le joueur est Déconcentré. Il en va de même pour d'autres Compétences semblables comme Blocage – le joueur avec Blocage est Plaqué quand on applique Les Deux Plaqués."),
    (OLD, "Quand Délestage se déclenche", ["delestage"], "Q : Quand Délestage se déclenche-t-il ? (p. 128)\nR : Juste avant la résolution de l'Action de Blocage ou de l'Action Spéciale ciblée. Délestage précise qu'il peut être utilisé quand un joueur adverse effectue certaines actions. Si un joueur annonce un Blitz contre le joueur ayant Délestage, le joueur qui blitze se Déplace normalement puis, au moment de jeter le Blocage, la cible peut utiliser Délestage."),
    (OLD, "Délestage avec une bombe", ["delestage", "bombardier"], "Q : Puis-je utiliser la Compétence Délestage avec une bombe ? (p. 128)\nR : Non. Un joueur doit être en possession du ballon pour utiliser Délestage, et il ne peut faire qu'une Passe Rapide avec le ballon."),
    (OLD, "Fourchette et Repoussement en chaîne", ["fourchette"], "Q : Si un Blocage provoque un Repoussement en chaîne et que le joueur qui bloque a la Compétence Fourchette, chaque joueur Repoussé gagne-t-il l'état Fourchette ? (p. 128)\nR : Non. Seule la cible du Blocage gagne l'état Fourchette."),
    (OLD, "État Fourchette et soutiens d'Agression", ["fourchette", "actions-d-agression"], "Q : Un joueur sous l'état Fourchette peut-il fournir des Soutiens Offensifs ou Défensifs pour une Agression ? (p. 128)\nR : Non."),
    (OLD, "Fumblerooski et Intervention du Public", ["fumblerooski"], "Q : Si un joueur avec Fumblerooski a le ballon et peut marquer un Touchdown sans jeter de dé, mais pose le ballon au sol pendant son activation, faut-il quand même déterminer si le Public Intervient ? (p. 128)\nR : Oui. Poser sans cesse le ballon, c'est juste Temporiser en faisant le malin !"),
    (CHANGED, "Projection pendant un Blitz", ["projection", "glissade-controlee", "actions-de-blitz"], "Q : Puis-je utiliser Projection pendant un Blitz ? (p. 128)\nR : On ne peut pas utiliser Projection pour choisir la case où la cible est Repoussée, car cette capacité de Projection s'applique quand on annonce un Blocage – pendant un Blitz, on effectue un Blocage, on ne l'annonce pas.\n\nProjection empêche quand même les adversaires d'utiliser Glissade Contrôlée pendant un Blitz, car cette capacité de Projection s'applique quand on effectue un Blocage. Pendant un Blitz, on effectue bien un Blocage."),
    (OLD, "Projection et Repoussement en chaîne", ["projection", "glissade-controlee"], "Q : Si un joueur avec Projection fait un Blocage qui provoque un Repoussement en chaîne, Projection empêche-t-elle tous les joueurs repoussés d'utiliser Glissade Contrôlée ? (p. 128)\nR : Non, seulement la cible du Blocage."),
    (OLD, "Insignifiant : remplacer des joueurs", ["insignifiant", "jeu-en-ligue"], "Q : En établissant une équipe, au plus la moitié de mes joueurs peuvent avoir le Trait Insignifiant. En ligue, puis-je renvoyer tous les joueurs non Insignifiants après le premier match et les remplacer par des joueurs Insignifiants ? (p. 129)\nR : Oui, tant que les renvois ne vous font pas passer sous 11 joueurs (voir p. 99). Nous vous conseillons toutefois d'en parler d'abord avec le Commissaire de votre ligue."),
    (OLD, "Agresseur Solitaire et double relancé", ["agresseur-solitaire"], "Q : Un joueur avec Agresseur Solitaire obtient un double sur le Jet d'Armure. Si je le relance et que la relance n'est pas un double, le joueur est-il quand même Expulsé ? (p. 130)\nR : Non. Le double a été relancé et n'existe donc plus pour déterminer le résultat."),
    (OLD, "État Croqué et Farceur", ["farceur"], "Q : Un joueur sous l'état Croqué peut-il être retiré du terrain grâce au Trait Farceur ? (p. 131 et p. 138)\nR : Oui. Le joueur Farceur est retiré du terrain et placé ailleurs, ce qui met fin à l'état Croqué."),
    (OLD, "Petit Remontant et Déconcentré", ["petit-remontant"], "Q : Un joueur peut-il profiter du Trait Petit Remontant si le joueur qui a ce Trait est Déconcentré ? (p. 132)\nR : Non."),
    (OLD, "Blocage Multiple : soutiens entre cibles", ["blocage-multiple"], "Q : Si un joueur utilise Blocage Multiple pour bloquer deux adversaires, ceux-ci peuvent-ils se fournir des Soutiens Défensifs ? (p. 132)\nR : Oui, s'ils fourniraient normalement des Soutiens Défensifs. Comme les deux Blocages ont lieu en même temps, déterminez normalement les Soutiens Défensifs de chaque cible, en comptant l'autre cible, puis jetez les Dés de Blocage."),
    (OLD, "Blocage Multiple et Actions Spéciales", ["blocage-multiple", "poignard", "tronconneuse"], "Q : Puis-je utiliser des Actions Spéciales comme Poignard ou Attaque à la Tronçonneuse à la place des Blocages de Blocage Multiple ? (p. 132)\nR : Non. Blocage Multiple se déclenche quand on annonce une Action de Blocage. Poignard et Attaque à la Tronçonneuse sont des Actions Spéciales distinctes, qui peuvent être annoncées, ou remplacer l'Action de Blocage effectuée dans une Action de Blitz."),
    (OLD, "Blocage Multiple pendant un Blitz", ["blocage-multiple", "actions-de-blitz"], "Q : Puis-je utiliser Blocage Multiple dans une Action de Blitz ? (p. 132)\nR : Non. La Compétence Blocage Multiple s'utilise quand un joueur annonce une Action de Blocage – une Action de Blitz consiste à annoncer une Action de Blitz et à effectuer une Action de Blocage dans son cadre, donc Blocage Multiple ne se déclenche pas."),
    (OLD, "Agression gratuite de Marteau-pilon", ["marteau-pilon", "actions-d-agression"], "Q : L'Agression gratuite de Marteau-pilon s'ajoute-t-elle à mon Agression du tour ? Puis-je faire une Agression normale en plus ? Plusieurs joueurs peuvent-ils faire des Agressions gratuites de Marteau-pilon dans le même tour ? Les règles qui avantagent une Action d'Agression (ex. Joueur Déloyal ou Agresseur Solitaire) fonctionnent-elles pour une Agression accordée par Marteau-pilon ? (p. 133)\nR : Oui à tout."),
    (OLD, "Chaîne et Boulet et Saboteur", ["chaines-et-boulet", "saboteur"], "Q : Un joueur avec le Trait Chaîne et Boulet peut-il avoir la Compétence Saboteur ? (p. 135)\nR : Oui, tant qu'il a aussi le Trait Arme Secrète."),
    (OLD, "Arme sabotée d'un joueur à Chaîne et Boulet", ["saboteur", "chaines-et-boulet"], "Q : Si l'arme sabotée d'un joueur avec Chaîne et Boulet se déclenche et qu'on obtient 4+, fait-on un jet de Blessure ou est-il automatiquement K.-O. ? (p. 135)\nR : Automatiquement K.-O. Avant tout Jet d'Armure, le joueur est retiré du terrain et automatiquement mis K.-O."),
    (OLD, "Soutiens offensifs d'une Agression", ["actions-d-agression", "joueur-deloyal"], "Q : Puis-je choisir de ne pas ajouter les Soutiens Offensifs au Jet d'Armure d'une Agression ? Cela éviterait l'Expulsion d'un joueur avec Joueur Déloyal sur un double. (p. 136)\nR : Vous pouvez choisir de ne pas ajouter les Soutiens Offensifs au Jet d'Armure d'une Agression, car ils « peuvent s'appliquer », mais ce choix se fait en faisant le Jet d'Armure : vous devez annoncer quels Soutiens donnent un modificateur de +1 avant de jeter les dés, donc avant de connaître le résultat. Notez que les modificateurs de Soutiens Défensifs ne sont pas facultatifs et s'appliquent toujours."),
    (OLD, "Poignard et Frappe-et-court pendant un Blitz", ["poignard", "frappe-et-court"], "Q : Si j'ai un joueur avec le Trait Poignard et la Compétence Frappe-et-court, puis-je quand même bouger d'une case si le Poignard est fait pendant une Action de Blitz ? Les règles de Poignard disent que l'activation prend fin aussitôt.\nR : Oui, le joueur peut bouger d'une case gratuite. Il ne peut pas aller plus loin comme il le ferait normalement lors d'une Action de Blitz, mais Frappe-et-court permet de bouger d'une case avant la fin de l'activation."),
    (OLD, "Stabilité contre Fourchette et Arracher le Ballon", ["stabilite", "fourchette", "arracher-le-ballon"], "Q : Avec Stabilité, si je choisis que mon joueur ne soit pas Repoussé, cela empêche-t-il l'état Fourchette d'être appliqué ou la Compétence Arracher le Ballon de fonctionner ? (p. 136)\nR : Oui. Comme le joueur n'a pas été Repoussé, ces Compétences ne se déclenchent pas et n'ont aucun effet."),
    (OLD, "Quand Appuis Sûrs s'applique", ["appuis-surs"], "Q : Quand la Compétence Appuis Sûrs prend-elle effet, et quand ne s'applique-t-elle pas ? Si j'obtiens un 6 et que le joueur n'est pas Plaqué ou ne Chute pas, cela annule-t-il par exemple les Turnovers ? (p. 136)\nR : Appuis Sûrs se déclenche quand un joueur devrait être Plaqué ou Chuter. Par exemple, sans s'y limiter : obtenir Attaquant Plaqué ou Les Deux Plaqués sur les Dés de Blocage ; être la cible d'une Action de Blocage où l'on obtient Trébuche ou Plaqué ; obtenir un 1 en Fonçant ; rater un Test d'Agilité en Esquivant. Dans tous ces cas, les règles disent explicitement que le joueur est Plaqué ou Chute. Le Coach jette alors un D6 pour Appuis Sûrs. Sur un 6, le joueur n'est pas Plaqué ou ne Chute pas : pas de Jet d'Armure, pas de Turnover, etc., et il continue comme s'il n'avait pas été affecté. Lors d'un Blocage, il reste Debout ; lors d'une Esquive, il arrive dans la case voulue et reste Debout, etc. Appuis Sûrs ne se déclenche que si une règle dit que le joueur est Plaqué ou s'il Chute. Par exemple, une Attaque à la Tronçonneuse fait directement un Jet d'Armure, et la Compétence Lutte dit que les deux joueurs sont Mis À Terre : dans ces cas, les règles ne disent pas que le joueur est Plaqué ou Chute, il ne peut donc pas jeter Appuis Sûrs."),
    (OLD, "Appuis Sûrs : relances et plusieurs jets", ["appuis-surs"], "Q : Puis-je utiliser des Relances d'Équipe sur le jet d'Appuis Sûrs ? Puis-je jeter Appuis Sûrs plusieurs fois dans un tour ? (p. 136)\nR : Oui aux deux."),
    (OLD, "Pots-de-vin sans Contester la Décision", ["pot-de-vin"], "Q : Si je ne peux pas Contester la Décision, puis-je quand même utiliser des Pots-de-vin ? (p. 144)\nR : Oui. Si vous ne pouvez pas Contester la Décision, vous sautez cette étape et passez directement aux Pots-de-vin."),
    (OLD, "Grim Croc d'Acier : Frénésie et Blocage Multiple", ["grim-croc-d-acier", "frenesie", "blocage-multiple"], "Q : Grim Croc d'Acier a Frénésie et Blocage Multiple, qu'un joueur ne peut normalement pas avoir ensemble. Comment cela fonctionne-t-il ?\nR : Si Grim utilise Blocage Multiple, Frénésie est ignorée pendant la résolution des Blocages. Et pourquoi peut-il avoir les deux ? Eh bien, c'est un Star Player !"),
]


def slugify(text):
    import unicodedata
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", text.replace("'", "-")).strip("-")


def tidy(text):
    """Texte du PDF : lignes de colonne recollées, puces et Q/R gardées sur leur ligne, Q et R en gras."""
    lines = [line.strip() for line in text.replace("“", "\"").replace("”", "\"").split("\n")]
    out = []
    for line in lines:
        if not line:
            continue
        starts = re.match(r"^(•|-|Q:|A:|A\.|Designers’ Note:|Note:)", line)
        if out and not starts and not out[-1].endswith((":", ".", "!", "?", "\"")) or (out and not starts and out[-1].startswith(("Page", "Pages", "122"))):
            out[-1] += " " + line
        else:
            out.append(line)
    text = "\n".join(out)
    text = re.sub(r"^(Q:|A:|A\.)", r"[b]\1[/b]", text, flags=re.M)
    return text


def pages_of(text):
    found = re.findall(r"(?:pg\.|Pages?)\s*([\d ,&]+)", text)
    return ", ".join(p.strip(" ,&") for p in found if p.strip(" ,&")) or ""


def main():
    data = json.load(open(sys.argv[1], encoding="utf-8"))
    assert len(data["errata"]) == len(ERRATA) and len(data["qas"]) == len(QAS), (len(data["errata"]), len(data["qas"]))
    existing = {p.stem for p in Path("content").glob("*/*.txt")}
    out = Path("content/faq")
    out.mkdir(exist_ok=True)
    order = 0
    for kind, rows, table in (("Errata", data["errata"], ERRATA), ("Question-réponse", data["qas"], QAS)):
        for english, (status, title, clarifies, french) in zip(rows, table):
            order += 1
            slug = f"faq-2026-11-{'errata-' if kind == 'Errata' else ''}{slugify(title)}"[:80].rstrip("-")
            first = english.split("\n")[0]
            heading = re.sub(r"^\d+ –", lambda m: "Page " + m.group(0), first) if kind == "Errata" else ""
            body = tidy(english)
            if kind == "Errata":
                body = f"[b]{tidy(heading)}[/b]\n" + "\n".join(body.split("\n")[1:])
            fields = {"faqKind": kind, "faqStatus": status, "bookPages": pages_of(english.split("\n")[0] if kind == "Errata" else english),
                      "faqDate": DATE, "clarifies": [s for s in clarifies if s in existing]}
            header = ["---", "type: FAQ", f"title: FAQ – {title}", f"sortKey: {order}", "sourceKind: GW_FAQ",
                      f"sourceRef: Blood Bowl Designer's Commentary, novembre 2026 — {PDF}", "fields: " + json.dumps(fields, ensure_ascii=False), "---"]
            translation = re.sub(r"(?<!\n)\n(?!\n)", "\n\n", french)
            path = out / f"{slug}.txt"
            notes = ""
            if path.exists() and "=== notes ===" in path.read_text(encoding="utf-8"):
                notes = "\n=== notes ===" + path.read_text(encoding="utf-8").split("=== notes ===", 1)[1].rstrip("\n") + "\n"
            path.write_text("\n".join(header) + "\n" + body + "\n\n=== traduction ===\n" + translation + "\n" + notes, encoding="utf-8", newline="\n")
    print(f"{order} entrées de la FAQ écrites dans content/faq/")


main()
