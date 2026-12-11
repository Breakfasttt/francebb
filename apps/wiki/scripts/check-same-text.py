"""
Garde-fou de la mise en forme (carte 231) : chaque fiche modifiée de content/ doit garder exactement les mêmes mots
que sa version de git (HEAD, ou la référence donnée par --base=…). Seules les balises BBCode peuvent bouger : mise en
forme ([b], [list], [table], [box]…) et liens ([wiki=…]). L'en-tête (type, titre, source, champs) ne doit pas changer.

  python -I scripts/check-same-text.py               (toutes les fiches modifiées depuis HEAD)
  python -I scripts/check-same-text.py --base=abc123 (depuis un autre commit)

Code de sortie 1 si une fiche a changé de texte, avec les mots en cause.
"""
import difflib
import re
import subprocess
import sys
from pathlib import Path

BASE = next((arg.split("=", 1)[1] for arg in sys.argv[1:] if arg.startswith("--base=")), "HEAD")
TAG = re.compile(r"\[/?(?:[a-z]+|\*)(?:=[^\]]*)?\]", re.I)


def words(text):
    # Mots du texte, balises retirées (pour montrer l'écart)
    return TAG.sub("", text).split()


def letters(text):
    # Suite exacte des caractères, balises et blancs retirés : seule la mise en forme et les liens peuvent changer
    return "".join(TAG.sub("", text).split())


def split(text):
    if text.startswith("---\n"):
        head, _, body = text[4:].partition("\n---\n")
        return head, body
    return "", text


def git_show(path):
    result = subprocess.run(["git", "show", f"{BASE}:apps/wiki/{path.as_posix()}"], capture_output=True)
    return result.stdout.decode("utf-8") if result.returncode == 0 else None


changed = subprocess.run(["git", "diff", "--name-only", BASE, "--", "content"], capture_output=True, text=True, encoding="utf-8").stdout.split()
problems = 0
for name in changed:
    path = Path(name).relative_to("apps/wiki") if name.startswith("apps/wiki/") else Path(name)
    if not path.exists() or path.suffix != ".txt":
        continue
    before = git_show(path)
    if before is None:
        continue  # fiche nouvelle : rien à comparer
    after = path.read_text(encoding="utf-8")
    head_before, body_before = split(before.replace("\r\n", "\n"))
    head_after, body_after = split(after.replace("\r\n", "\n"))
    old, new = words(body_before), words(body_after)
    if head_before != head_after:
        problems += 1
        print(f"EN-TÊTE CHANGÉ : {path}")
    if letters(body_before) != letters(body_after):
        problems += 1
        print(f"TEXTE CHANGÉ : {path}")
        for line in difflib.unified_diff(old, new, lineterm="", n=3):
            if line.startswith(("-", "+")) and not line.startswith(("---", "+++")):
                print("   ", line)
print(f"{len(changed)} fiche(s) comparée(s) à {BASE} ; {problems} problème(s).")
sys.exit(1 if problems else 0)
