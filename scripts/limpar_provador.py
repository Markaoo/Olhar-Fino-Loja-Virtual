"""Deixa só a frente da armação no recorte do provador.

1. A abertura de cada lente (buracos fechados pelo aro, de cada lado da ponte)
   vira o fecho convexo deles: o que aparecia lá dentro (haste vista através da
   lente, plaqueta, prateleira) some.
2. Fora do aro só fica o que está na faixa de cima (ponte, cantos, dobradiças)
   ou colado ao aro (aro dilatado pela espessura medida). Haste caindo para
   baixo, sombra e prateleira embaixo saem.
uso: python -I limpar_provador.py <pasta_webp> <saida>
"""
import sys, pathlib
import numpy as np
import cv2
from PIL import Image

# ajustes por armação (visto um a um na folha de comparação)
#   close: fecha falhas do aro antes de achar a lente
#   trim:  corta a lente pelo espelho do outro lado (para lente que vazou pelo aro)
AJUSTES = {
    "alma-quadrado-cinza": dict(close=False, trim=False),
    "pompeia-gatinho-verde": dict(close=True, trim=True),
}

def clean(rgba, close=True, trim=False):
    a = rgba[..., 3]
    h, w = a.shape
    solid = (a > 40).astype(np.uint8)
    # para achar a lente: aro translúcido ou fino conta como aro, e falhas
    # pequenas no aro são fechadas (senão o buraco "vaza" para fora)
    ring = cv2.morphologyEx((a > 8).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) if close else solid
    # buracos fechados: transparente que não encosta na borda da imagem
    empty = (1 - ring).astype(np.uint8)
    n, lab, stats, cent = cv2.connectedComponentsWithStats(empty, connectivity=4)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    holes = {0: np.zeros_like(solid), 1: np.zeros_like(solid)}
    mid = w / 2
    for i in range(1, n):
        if i in border or stats[i, cv2.CC_STAT_AREA] < 30:
            continue
        side = 0 if cent[i][0] < mid else 1
        holes[side][lab == i] = 1
    out_a = a.copy()
    allowed = np.zeros_like(solid)
    lens_info = []
    # eixo de simetria: centro da armação na faixa de cima
    cols = np.where(solid[: h // 3].any(axis=0))[0]
    axis = (cols.min() + cols.max()) / 2 if len(cols) else w / 2
    raw = {}
    for side in (0, 1):
        hm = holes[side]
        n2, lab2, st2, _ = cv2.connectedComponentsWithStats(hm, connectivity=4)
        if n2 <= 1:
            continue
        big = 1 + int(np.argmax(st2[1:, cv2.CC_STAT_AREA]))
        x, y, bw, bh = st2[big, :4]
        keep = np.zeros_like(hm)
        for j in range(1, n2):
            jx, jy, jw, jh, area = st2[j]
            cx, cy = jx + jw / 2, jy + jh / 2
            if j == big or (x - 0.05 * bw <= cx <= x + 1.05 * bw and y - 0.05 * bh <= cy <= y + 1.05 * bh):
                keep[lab2 == j] = 1
        raw[side] = cv2.findNonZero(keep).reshape(-1, 2).astype(np.float32)
    def hull_mask(pts):
        m = np.zeros_like(solid)
        cv2.fillConvexPoly(m, cv2.convexHull(pts.astype(np.int32)), 1)
        return m
    for side in raw:
        lens = hull_mask(raw[side])
        zone = lens.copy()
        other = raw.get(1 - side)
        if other is not None:
            m = other.copy(); m[:, 0] = 2 * axis - m[:, 0]
            mir = hull_mask(m)
            zone |= mir
            # lente que "vazou" pelo aro fica maior que a do outro lado: corta pelo espelho
            if trim:
                lens = lens & cv2.dilate(mir, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
        ys_, xs_ = np.where(lens)
        x, y, bw, bh = xs_.min(), ys_.min(), xs_.max() - xs_.min() + 1, ys_.max() - ys_.min() + 1
        ys = []
        for cx in range(x + bw // 5, x + 4 * bw // 5, 3):
            col = np.where(lens[:, cx])[0]
            if not len(col):
                continue
            yb = col.max() + 1
            k = 0
            while yb + k < h and ring[yb + k, cx]:
                k += 1
            ys.append(k)
        t = float(np.percentile(ys, 40)) if ys else 8.0
        t = min(max(4.0, t), 0.12 * bh)
        lens_info.append((lens, t, y, bh))
        inner = cv2.erode(lens, np.ones((3, 3), np.uint8))
        out_a[inner > 0] = 0
        r = int(round(t * 1.45 + 3))
        allowed |= cv2.dilate(zone, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
    if len(lens_info) == 2:
        # faixa de cima: até a metade da altura das lentes vale tudo (ponte, cantos)
        top = int(min(li[2] + li[3] * 0.5 for li in lens_info))
        allowed[:top] = 1
        # embaixo do aro não há nada da armação: corta logo abaixo da lente mais baixa
        bottom = max(li[2] + li[3] for li in lens_info)
        tb = max(li[1] for li in lens_info)
        allowed[int(bottom + 1.1 * tb + 2):] = 0
    else:
        allowed[:] = 1
    out_a[allowed == 0] = 0
    # sobras soltas: fica só o maior pedaço da armação
    s2 = (out_a > 40).astype(np.uint8)
    n3, lab3, st3, _ = cv2.connectedComponentsWithStats(s2, connectivity=8)
    if n3 > 2:
        big = 1 + int(np.argmax(st3[1:, cv2.CC_STAT_AREA]))
        small = (lab3 != big) & (lab3 > 0)
        # pedaços médios (outra metade, se a ponte for fina) ficam
        for j in range(1, n3):
            if j != big and st3[j, cv2.CC_STAT_AREA] > 0.08 * st3[big, cv2.CC_STAT_AREA]:
                small[lab3 == j] = False
        out_a[small] = 0
    soft_edge = cv2.GaussianBlur(out_a, (3, 3), 0)
    out_a = np.minimum(out_a, np.maximum(soft_edge, (out_a > 200) * 255).astype(np.uint8))
    res = rgba.copy()
    res[..., 3] = out_a
    return res

if __name__ == "__main__":
    src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    dst.mkdir(parents=True, exist_ok=True)
    names = sys.argv[3:] or [p.stem for p in sorted(src.glob("*.webp"))]
    for name in names:
        im = np.array(Image.open(src / f"{name}.webp").convert("RGBA"))
        Image.fromarray(clean(im, **AJUSTES.get(name, {}))).save(dst / f"{name}.webp", "WEBP", quality=92, method=6)
        print(name)







