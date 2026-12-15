"""Acabamento das fotos de campanha: nitidez leve, contraste e cor discretos, WebP.
uso: python -I campanha.py <pasta_origem> <pasta_destino> [lote]
lote 1 (padrão): fotos de 15/12/2026 (manhã). lote 2: abertura nova em desktop e celular (15/12/2026, tarde)."""
import sys, pathlib
from PIL import Image, ImageEnhance, ImageFilter
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
LOTE = sys.argv[3] if len(sys.argv) > 3 else "1"
NOMES = {
    "1": {
        "28": "abertura-gatinho-verde", "23": "abertura-aviador-mar", "26": "abertura-jardim",
        "27": "abertura-gatinho-sol", "20": "retrato-tartaruga", "21": "retrato-aviador",
        "22": "retrato-redondo-metal", "24": "retrato-degrade", "25": "retrato-gatinho-verde",
    },
    # Abertura: versão larga (computador) e 4:5 (celular) de cada foto; retratos para óculos de grau.
    "2": {
        "37": "abertura-mulher-desktop", "35": "abertura-mulher-mobile",
        "38": "abertura-promo-desktop", "36": "abertura-promo-mobile",
        "32": "retrato-parque", "33": "retrato-janela", "34": "retrato-colunas",
    },
}[LOTE]
for n, nome in NOMES.items():
    im = Image.open(src / f"{n}.webp").convert("RGB")
    # Lote 2 já vem tratado e com texto na arte: nitidez mais leve, para não serrilhar as letras.
    leve = LOTE == "2"
    im = im.filter(ImageFilter.UnsharpMask(radius=1.0 if leve else 1.4, percent=30 if leve else 45, threshold=3))
    im = ImageEnhance.Contrast(im).enhance(1.03 if leve else 1.04)
    im = ImageEnhance.Color(im).enhance(1.02 if leve else 1.03)
    im.save(dst / f"{nome}.webp", "WEBP", quality=90 if leve else 86, method=6)
    if n == "27":  # recorte vertical para a categoria de sol
        w, h = im.size
        cw = int(h * 4 / 5)
        x = min(w - cw, int(w * 0.70 - cw / 2))
        im.crop((x, 0, x + cw, h)).save(dst / "retrato-gatinho-sol.webp", "WEBP", quality=86, method=6)
    print(nome, im.size)
