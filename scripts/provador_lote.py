"""Converte os PNG corrigidos do provador (lote 46) em webp 900 px + âncoras das lentes."""
import sys, pathlib, json
import numpy as np, cv2
from PIL import Image, ImageDraw

SRC = pathlib.Path(sys.argv[1]); DST = pathlib.Path(sys.argv[2]); CHK = pathlib.Path(sys.argv[3])
DST.mkdir(parents=True, exist_ok=True); CHK.mkdir(parents=True, exist_ok=True)
MAP = {2596: "bruma-gatinho-degrade", 2601: "ambar-gatinho-tartaruga", 2605: "cetim-quadrado-nude",
 2609: "nevoa-quadrado-cinza-cristal", 2613: "lume-redondo-degrade", 2621: "canela-oval-tartaruga",
 2626: "prisma-geometrico-preto-cristal", 2630: "sumare-degrade-verde-rosa", 2636: "eclipse-quadrado-clip-polarizado",
 2642: "lirio-geometrico", 2647: "iris-gatinho-preto-cristal", 2652: "mel-gatinho-tartaruga", 2657: "seda-quadrado-grafite",
 2663: "pinheiros-quadrado-cristal", 2667: "onix-gatinho-preto", 2672: "lapa-gatinho-meio-aro", 2677: "avela-gatinho-marrom",
 2682: "petala-gatinho", 2687: "sereno-quadrado-degrade", 2692: "pompeia-gatinho-verde", 2697: "magnolia-quadrado-preto",
 2701: "camelia-quadrado-preto-rose", 2713: "dalia-oval-rose", 2722: "safira-gatinho-metal", 2727: "celeste-quadrado-azul",
 2737: "aurora-gatinho-fume", 2742: "cedro-retangular-marrom", 2757: "jundiai-oval-sem-aro", 2767: "ebano-gatinho-solar",
 2772: "siena-quadrado-solar", 2777: "horizonte-retangular-meio-aro", 2782: "brisa-retangular-cinza-cristal",
 2787: "bossa-browline", 2791: "anastacio-quadrado-champanhe", 2796: "oceano-retangular-marinho", 2801: "lua-redondo-metal",
 2806: "alma-quadrado-cinza", 2816: "mare-quadrado-solar-esportivo", 2820: "areia-quadrado-solar"}

out = {}
for num, slug in MAP.items():
    im = Image.open(SRC / f"IMG_{num}.png").convert("RGBA")
    a = np.array(im)[..., 3]
    ys, xs = np.where(a > 20)
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    W = 900; H = round(im.height * W / im.width)
    im = im.resize((W, H), Image.LANCZOS)
    arr = np.array(im); a = arr[..., 3]
    # lentes = regiões menos opacas que o aro, fechadas (não tocam a borda)
    best = None
    for thr in (40, 120, 200, 235):
        m = (a < thr).astype(np.uint8)
        n, lab, st, cen = cv2.connectedComponentsWithStats(m, connectivity=4)
        c = []
        for j in range(1, n):
            x, y, w, h, area = st[j]
            if x == 0 or y == 0 or x + w >= W or y + h >= H: continue
            if area < 0.03 * W * H: continue
            c.append((area, cen[j], (x, y, w, h)))
        c.sort(key=lambda t: -t[0])
        left = [t for t in c if t[1][0] < W / 2]; right = [t for t in c if t[1][0] >= W / 2]
        if left and right:
            best = (thr, left[0], right[0]); break
    if not best:
        print("SEM LENTES", num, slug); continue
    thr, L, R = best
    # centro = centro da caixa da lente (mais estável que o centróide em gatinho)
    def ctr(t):
        x, y, w, h = t[2]; return round(x + w / 2, 1), round(y + h / 2, 1)
    (lx, ly), (rx, ry) = ctr(L), ctr(R)
    im.save(DST / f"{slug}.webp", "WEBP", quality=92, method=6)
    out[slug] = dict(width=W, height=H, lenses=[dict(x=lx, y=ly), dict(x=rx, y=ry)], thr=thr, num=num)
    chk = Image.new("RGBA", im.size, (235, 225, 210, 255)); chk.alpha_composite(im)
    d = ImageDraw.Draw(chk)
    for x, y in ((lx, ly), (rx, ry)): d.ellipse((x - 8, y - 8, x + 8, y + 8), fill=(255, 0, 0, 255))
    chk.convert("RGB").save(CHK / f"{slug}.jpg", quality=80)
json.dump(out, open(DST.parent / "prov46.json", "w"), indent=1)
for s, v in out.items():
    l, r = v["lenses"]
    print(f'  "{s}": {{ width: {v["width"]}, height: {v["height"]}, lenses: [{{ x: {l["x"]}, y: {l["y"]} }}, {{ x: {r["x"]}, y: {r["y"]} }}] }},  // thr {v["thr"]}')
