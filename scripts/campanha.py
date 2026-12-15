"""Acabamento das fotos de campanha: nitidez leve, contraste e cor discretos, WebP.
uso: python -I campanha.py <pasta_origem> <pasta_destino>"""
import sys, pathlib
from PIL import Image, ImageEnhance, ImageFilter
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
NOMES = {
    "28": "abertura-gatinho-verde", "23": "abertura-aviador-mar", "26": "abertura-jardim",
    "27": "abertura-gatinho-sol", "20": "retrato-tartaruga", "21": "retrato-aviador",
    "22": "retrato-redondo-metal", "24": "retrato-degrade", "25": "retrato-gatinho-verde",
}
for n, nome in NOMES.items():
    im = Image.open(src / f"{n}.webp").convert("RGB")
    im = im.filter(ImageFilter.UnsharpMask(radius=1.4, percent=45, threshold=3))
    im = ImageEnhance.Contrast(im).enhance(1.04)
    im = ImageEnhance.Color(im).enhance(1.03)
    im.save(dst / f"{nome}.webp", "WEBP", quality=86, method=6)
    if n == "27":  # recorte vertical para a categoria de sol
        w, h = im.size
        cw = int(h * 4 / 5)
        x = min(w - cw, int(w * 0.70 - cw / 2))
        im.crop((x, 0, x + cw, h)).save(dst / "retrato-gatinho-sol.webp", "WEBP", quality=86, method=6)
    print(nome, im.size)

