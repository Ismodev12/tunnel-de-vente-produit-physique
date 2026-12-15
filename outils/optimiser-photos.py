"""Télécharge les photos Unsplash du tunnel et les optimise en WebP.

Usage : python outils/optimiser-photos.py            (toutes les photos)
        python outils/optimiser-photos.py cadeau-     (seulement celles dont le nom commence ainsi)
Chaque entrée : nom du fichier, id Unsplash, largeur, ratio (l, h) ou None, centrage (x, y).
Les photos Unsplash sont libres d'utilisation commerciale (licence Unsplash).
"""
import io
import pathlib
import sys
import urllib.request

from PIL import Image, ImageOps

RACINE = pathlib.Path(__file__).resolve().parent.parent
SORTIE = RACINE / "images"
SORTIE.mkdir(exist_ok=True)

PHOTOS = [
    # Héros
    ("hero-accueil", "1782931684641-39b88b348e1e", 1100, (4, 5), (0.5, 0.35)),
    # Affiches des vidéos (16:9 et 9:16)
    ("video-rituel", "1728727217834-b190862837a3", 1600, (16, 9), (0.5, 0.4)),
    ("video-vente", "1581182800629-7d90925ad072", 1600, (16, 9), (0.5, 0.35)),
    ("video-avis-1", "1599847987657-881f11b92a75", 640, (9, 16), (0.5, 0.5)),
    ("video-avis-2", "1655026392641-bf283a5f12d4", 640, (9, 16), (0.5, 0.5)),
    ("video-avis-3", "1693004927824-f2623bbedc8b", 640, (9, 16), (0.5, 0.5)),
    # Produits
    ("produit-huile", "1597931752949-98c74b5b159f", 900, (4, 5), (0.5, 0.5)),
    ("produit-essence", "1623143445418-40c192fa3d11", 900, (4, 5), (0.5, 0.5)),
    ("produit-serum", "1707539160277-e39464517645", 900, (4, 5), (0.5, 0.55)),
    ("produit-creme", "1609097164502-59a1f0f9a66f", 900, (4, 5), (0.5, 0.6)),
    ("coffret", "1785581778868-79100f7fe56c", 1400, (5, 4), (0.5, 0.5)),
    ("gamme", "1649005203762-8bbd673468dc", 1400, (16, 10), (0.5, 0.6)),
    ("flacon-marbre", "1576426863848-c21f53c60b19", 900, (4, 5), (0.35, 0.5)),
    ("flacon-mousse", "1770048792339-d8f8d8d2dbeb", 900, (4, 5), (0.5, 0.5)),
    # Textures et ingrédients
    ("texture-1", "1748543668646-e81cda0890f3", 1000, (1, 1), (0.5, 0.5)),
    ("texture-2", "1748543668676-ea8241cb3886", 1000, (1, 1), (0.5, 0.5)),
    ("texture-3", "1748543668699-a8a9398e9161", 1000, (1, 1), (0.5, 0.5)),
    ("texture-4", "1748543668751-902d6461890d", 1000, (1, 1), (0.4, 0.5)),
    ("lotus", "1616435577207-ca90abc6b732", 1100, (4, 5), (0.5, 0.5)),
    # Personnes
    ("fondatrice", "1695757002354-8bca71d087c7", 1000, (4, 5), (0.5, 0.4)),
    ("avis-1", "1784218344575-589dd109db66", 240, (1, 1), (0.5, 0.3)),
    ("avis-2", "1600481176431-47ad2ab2745d", 240, (1, 1), (0.5, 0.3)),
    ("avis-3", "1761207054290-6d855fce88b3", 240, (1, 1), (0.5, 0.25)),
    ("avis-4", "1758598304384-1f678eabdd4f", 240, (1, 1), (0.55, 0.4)),
    ("avis-5", "1770393391946-7d9b658deec3", 240, (1, 1), (0.5, 0.25)),
    ("avis-6", "1783503714468-52b54555d539", 240, (1, 1), (0.5, 0.4)),
    # Cadeaux offerts
    ("cadeau-bandeau", "1609357912334-e96886c0212b", 800, (4, 5), (0.5, 0.3)),
    ("cadeau-creme", "1611080541599-8c6dbde6ed28", 800, (4, 5), (0.5, 0.5)),
    ("cadeau-carnet", "1590708024614-4edd2104a840", 800, (4, 5), (0.5, 0.45)),
    ("cadeau-trousse", "1538022890810-8f4000ca9a10", 800, (4, 5), (0.5, 0.75)),
    # Carnet de peau : la même modèle d'une séance à l'autre (J1, J7, J14, J28)
    ("carnet-j1", "1728727325013-6aa5218a1d6d", 720, (1, 1), (0.41, 0.4)),
    ("carnet-j7", "1728727187824-85f1c610a671", 720, (1, 1), (0.26, 0.4)),
    ("carnet-j14", "1728727217834-b190862837a3", 720, (1, 1), (0.14, 0.4)),
    ("carnet-j28", "1728727267814-792db55ce678", 720, (1, 1), (0.0, 0.4)),
    # Page de capture : portrait de la même modèle que le carnet
    ("capture-portrait", "1728727375957-b67c0468ca1b", 900, (4, 5), (0.43, 0.35)),
    # Bénéfices : une photo par bande
    ("benefice-centella", "1750437527283-2958f14e15ce", 900, (5, 6), (0.5, 0.5)),
    ("benefice-reveil", "1552650272-b8a34e21bc4b", 900, (5, 6), (0.55, 0.4)),
    ("benefice-texture", "1585945037805-5fd82c2e60b1", 900, (5, 6), (0.5, 0.4)),
    ("benefice-eclat", "1767884022378-7909a74a15ab", 900, (5, 6), (0.5, 0.35)),
    ("benefice-gamme", "1649005203762-8bbd673468dc", 900, (5, 6), (0.42, 0.6)),
    ("benefice-bain", "1566423001029-a6d817b725ab", 900, (5, 6), (0.62, 0.5)),
]


def telecharger(photo_id: str) -> Image.Image:
    url = f"https://images.unsplash.com/photo-{photo_id}?w=2400&q=90&fm=jpg"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return Image.open(io.BytesIO(r.read())).convert("RGB")


def main() -> None:
    total = 0
    filtre = sys.argv[1] if len(sys.argv) > 1 else ""
    for nom, photo_id, largeur, ratio, centre in PHOTOS:
        if not nom.startswith(filtre):
            continue
        im = telecharger(photo_id)
        if ratio:
            hauteur = round(largeur * ratio[1] / ratio[0])
            im = ImageOps.fit(im, (largeur, hauteur), Image.LANCZOS, centering=centre)
        else:
            im.thumbnail((largeur, largeur * 3), Image.LANCZOS)
        chemin = SORTIE / f"{nom}.webp"
        im.save(chemin, "WEBP", quality=78, method=6)
        poids = chemin.stat().st_size // 1024
        total += poids
        print(f"{nom:16} {im.size[0]}x{im.size[1]}  {poids} Ko")
    print(f"Total : {total} Ko pour {len(PHOTOS)} photos")


if __name__ == "__main__":
    main()
