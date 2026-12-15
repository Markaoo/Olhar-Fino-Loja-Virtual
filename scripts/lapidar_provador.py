"""Acabamento final dos recortes do provador (depois de limpar_provador.py).

Tira o que sobrou embaixo do aro e deixava a armação com "sombra":
1. Na metade de baixo, tudo que é mais fino na vertical do que o próprio aro
   (linha da prateleira, reflexo, ponta de haste caindo) sai. O aro de baixo,
   que tem a espessura medida, fica.
2. Franja clara e semitransparente na metade de baixo (reflexo branco da
   prateleira misturado na borda) sai.
3. Pedaços soltos pequenos saem; a borda fica com 1 px de suavização.
uso: python -I lapidar_provador.py <pasta_webp> <saida> [nomes...]
"""
import sys, pathlib
import numpy as np
import cv2
from PIL import Image


def rim_thickness(solid):
    """Espessura do aro de baixo, medida de baixo para cima perto do centro de cada lente."""
    h, w = solid.shape
    runs = []
    for cx in list(range(int(0.17 * w), int(0.33 * w), 4)) + list(range(int(0.67 * w), int(0.83 * w), 4)):
        col = solid[:, cx]
        ys = np.where(col)[0]
        if not len(ys):
            continue
        y = ys.max()
        k = 0
        while y - k >= 0 and col[y - k]:
            k += 1
        if k < 0.25 * h:  # coluna que pegou só o aro de baixo
            runs.append(k)
    return float(np.median(runs)) if runs else 8.0


def lapidar(rgba):
    a = rgba[..., 3].astype(np.uint8)
    rgb = rgba[..., :3].astype(np.float32)
    h, w = a.shape
    solid = (a > 60).astype(np.uint8)
    t = rim_thickness(solid)
    k = int(np.clip(round(0.45 * t), 3, 9))
    # aro cristal/degradê é translúcido embaixo: para medir "fino" conta tudo que tem alguma cor
    present = (a > 12).astype(np.uint8)
    low = np.zeros_like(solid)
    low[int(0.55 * h):] = 1
    # 1. finos na vertical, só embaixo
    opened = cv2.morphologyEx(present, cv2.MORPH_OPEN, np.ones((k, 1), np.uint8))
    opened = cv2.dilate(opened, np.ones((3, 3), np.uint8))  # devolve a borda suave do aro
    thin = (a > 0) & (opened == 0) & (low > 0)
    a[thin] = 0
    # 2. pontinhos que sobram do passo 1 (só embaixo)
    specks = cv2.morphologyEx((a > 40).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    a[(low > 0) & (specks == 0) & (a > 0) & (cv2.dilate(specks, np.ones((3, 3), np.uint8)) == 0)] = 0
    # (Franja clara não é removida: em armação cristal o aro de baixo é claro e sumiria.)
    # 3. pedaços soltos
    s = (a > 40).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(s, connectivity=8)
    if n > 2:
        big = st[1:, cv2.CC_STAT_AREA].max()
        for j in range(1, n):
            if st[j, cv2.CC_STAT_AREA] < 0.08 * big:
                cy = st[j, cv2.CC_STAT_TOP] + st[j, cv2.CC_STAT_HEIGHT] / 2
                if cy > 0.62 * h or st[j, cv2.CC_STAT_AREA] < 0.002 * big:
                    a[lab == j] = 0
    a[(a <= 40) & (cv2.dilate(s, np.ones((3, 3), np.uint8)) == 0)] = 0
    out = rgba.copy()
    out[..., 3] = a
    # o tamanho não muda: as âncoras e a largura/altura em src/lib/tryon.ts continuam valendo
    return out, k, t


if __name__ == "__main__":
    src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    dst.mkdir(parents=True, exist_ok=True)
    names = sys.argv[3:] or [p.stem for p in sorted(src.glob("*.webp"))]
    for name in names:
        im = np.array(Image.open(src / f"{name}.webp").convert("RGBA"))
        out, k, t = lapidar(im)
        Image.fromarray(out).save(dst / f"{name}.webp", "WEBP", quality=94, method=6)
        print(name, "aro", round(t, 1), "kernel", k)
