"""
Extraction des pages du livre de règles (PDF fait d'images, sans texte) en images JPEG, une page à la fois, pour la
saisie mot pour mot (carte 229, lot 5, étape 2). Chaque page n'est chargée qu'au moment de l'extraire : peu de mémoire.

  python -I scripts/pdf-pages.py <fichier.pdf> <dossier de sortie> <première page> <dernière page> [largeur]

Les numéros sont ceux du lecteur PDF (1 = première page du fichier). Largeur par défaut : 1600 pixels.
"""
import io
import sys
from pathlib import Path

from PIL import Image
from pypdf import PdfReader

pdf, out, first, last = sys.argv[1], Path(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
width = int(sys.argv[5]) if len(sys.argv) > 5 else 1600
out.mkdir(parents=True, exist_ok=True)
reader = PdfReader(pdf)
for number in range(first, min(last, len(reader.pages)) + 1):
    page = reader.pages[number - 1]
    images = list(page.images)
    if not images:
        print(f"page {number} : aucune image")
        continue
    largest = max(images, key=lambda img: len(img.data))
    picture = Image.open(io.BytesIO(largest.data)).convert("RGB")
    if picture.width > width:
        picture = picture.resize((width, round(picture.height * width / picture.width)), Image.LANCZOS)
    target = out / f"p{number:03d}.jpg"
    picture.save(target, quality=85)
    print(f"page {number} : {target.name} {picture.width}x{picture.height} ({len(images)} image(s) dans la page)")
    del picture, images, largest
