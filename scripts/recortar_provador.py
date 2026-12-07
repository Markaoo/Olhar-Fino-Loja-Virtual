"""Recorta a frente das armações a partir das fotos reais, para o provador.

Gera um WebP transparente por armação (lentes vazadas, sem etiqueta, haste ou
sombra atrás da lente) e imprime as âncoras (centro de cada lente) em JSON.

uso: python -I recortar_provador.py <pasta_fotos> <pasta_saida> <slug=arquivo[:corte[:canny_baixo:canny_alto]]> ...
  corte (opcional): fração da largura da armação abaixo da lente que ainda é aro
  (padrão 0.06). Serve para tirar a sombra na prateleira. Canny (padrão 40:110):
  baixe quando a borda interna do aro for fraca e a lente 'vazar' para o aro.
"""
import json
import pathlib
import sys

import cv2
import numpy as np

SMALL = 250  # escala de trabalho para estimar o fundo
OUT_W = 900  # largura final do recorte


def estimate_background(img):
    """Fundo liso estimado sem a armação: mediana grande + inpaint das áreas diferentes."""
    small = cv2.resize(img, (SMALL, SMALL), interpolation=cv2.INTER_AREA)
    bg = cv2.medianBlur(small, 41)
    for _ in range(3):
        diff = np.abs(small.astype(np.int16) - bg.astype(np.int16)).max(axis=2)
        mask = (diff > 14).astype(np.uint8) * 255
        mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
        bg = cv2.inpaint(small, mask, 7, cv2.INPAINT_TELEA)
        bg = cv2.GaussianBlur(bg, (0, 0), 3)
    h, w = img.shape[:2]
    return cv2.resize(bg, (w, h), interpolation=cv2.INTER_CUBIC)


def regions(barrier, alpha):
    """Separa as regiões livres (sem borda) em: lentes, fora da armação e miolo do aro.

    Lente = região fechada com cor de fundo (vazada), as duas maiores, com fecho convexo
    para cobrir hastes e etiquetas vistas através dela. Fora = encosta na borda da foto,
    ou é um vão com cor de fundo (ex.: embaixo da ponte). O resto é o próprio aro.
    """
    free = (barrier == 0).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(free, 4)
    h, w = barrier.shape
    sums = np.bincount(labels.ravel(), weights=alpha.ravel(), minlength=n)
    outside = np.zeros((h, w), np.uint8)
    holes = []
    for i in range(1, n):
        x, y, bw, bh, area = stats[i]
        mean_alpha = sums[i] / area
        if x == 0 or y == 0 or x + bw >= w or y + bh >= h:
            outside[labels == i] = 1
        elif mean_alpha < 0.45 and area > 0.002 * h * w:
            holes.append((area, i))
    holes.sort(reverse=True)
    lenses = []
    for _, i in holes[:2]:
        if stats[i][cv2.CC_STAT_AREA] < 0.004 * h * w:
            continue
        hull = cv2.convexHull(cv2.findNonZero((labels == i).astype(np.uint8)))
        m = np.zeros((h, w), np.uint8)
        cv2.fillConvexPoly(m, hull, 1)
        lenses.append(m)
    for _, i in holes[2:]:
        outside[labels == i] = 1
    lenses.sort(key=lambda m: cv2.moments(m)["m10"] / max(cv2.moments(m)["m00"], 1))
    return lenses, outside

def process(path, cut_ratio, low=40, high=110):
    img = cv2.imread(str(path)).astype(np.uint8)
    bg = estimate_background(img)
    f = img.astype(np.float32)
    b = bg.astype(np.float32)
    d = np.abs(f - b).max(axis=2)
    alpha = np.clip((d - 9) / 30, 0, 1)

    # Barreiras = bordas nítidas (aro, hastes). A linha da prateleira e as sombras são suaves e não entram.
    gray = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), (5, 5), 0)
    edges = cv2.Canny(gray, low, high)
    for ch in cv2.split(cv2.GaussianBlur(img, (5, 5), 0)):
        edges |= cv2.Canny(ch, low, high)
    barrier = cv2.dilate(edges, np.ones((5, 5), np.uint8))
    lenses, outside = regions(barrier, alpha)
    if len(lenses) != 2:
        raise SystemExit(f"{path.name}: achei {len(lenses)} lentes, esperava 2")
    frame = 1 - outside
    lens_any = np.maximum(lenses[0], lenses[1])
    frame[lens_any > 0] = 0
    frame = cv2.erode(frame, np.ones((3, 3), np.uint8))
    alpha *= cv2.GaussianBlur(frame.astype(np.float32), (3, 3), 0)
    # Corta abaixo do aro de baixo (a sombra na prateleira).
    ys, xs = np.nonzero(alpha > 0.2)
    width = xs.max() - xs.min()
    lens_bottom = max(np.nonzero(m)[0].max() for m in lenses)
    alpha[int(lens_bottom + cut_ratio * width):] = 0
    # Pontas das hastes apoiadas na prateleira (fios finos fora da frente, na metade de baixo).
    lens_cy = int(np.mean([np.nonzero(m)[0].mean() for m in lenses]))
    left = np.nonzero(lenses[0].any(axis=0))[0].min()
    right = np.nonzero(lenses[1].any(axis=0))[0].max()
    outer = np.zeros_like(alpha, bool)
    outer[lens_cy:, : max(int(left - 0.02 * width), 0)] = True
    outer[lens_cy:, int(right + 0.02 * width):] = True
    thick = cv2.morphologyEx((alpha > 0.25).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    thick = cv2.dilate(thick, np.ones((3, 3), np.uint8)).astype(bool)
    alpha[outer & ~thick] = 0

    # Cor "limpa" da armação nas bordas semitransparentes (tira o fundo misturado).
    a = np.maximum(alpha, 0.05)[..., None]
    fg = np.clip((f - (1 - alpha[..., None]) * b) / a, 0, 255)

    ys, xs = np.nonzero(alpha > 0.04)
    h, w = alpha.shape
    x0, x1 = max(xs.min() - 4, 0), min(xs.max() + 5, w)
    y0, y1 = max(ys.min() - 4, 0), min(ys.max() + 5, h)
    rgba = np.dstack([fg, alpha * 255]).astype(np.uint8)[y0:y1, x0:x1]
    scale = OUT_W / rgba.shape[1]
    rgba = cv2.resize(rgba, (OUT_W, round(rgba.shape[0] * scale)), interpolation=cv2.INTER_AREA)

    anchors = []
    for m in lenses:
        mm = cv2.moments(m)
        cx, cy = mm["m10"] / mm["m00"], mm["m01"] / mm["m00"]
        mx = np.nonzero(m.any(axis=0))[0]
        anchors.append({"x": round((cx - x0) * scale, 1), "y": round((cy - y0) * scale, 1), "w": round((mx.max() - mx.min()) * scale, 1)})
    return rgba, {"width": OUT_W, "height": rgba.shape[0], "lenses": anchors}


def main():
    src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    result = {}
    for arg in sys.argv[3:]:
        slug, rest = arg.split("=", 1)
        name, *opts = rest.split(":")
        cut = float(opts[0]) if opts else 0.06
        canny = [int(v) for v in opts[1:3]] if len(opts) >= 3 else [40, 110]
        rgba, meta = process(src / name, cut, *canny)
        cv2.imwrite(str(out / f"{slug}.webp"), rgba, [cv2.IMWRITE_WEBP_QUALITY, 92])
        result[slug] = meta
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
