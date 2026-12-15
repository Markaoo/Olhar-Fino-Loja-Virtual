"""Trata as fotos de armação tiradas na caixa de luz cinza (lote de 12/2026).

Só correções de fotografia, sem IA: tira a vinheta do spot (o fundo é medido
em volta da armação e dividido), acerta o branco para o marfim da loja,
contraste local leve e nitidez. Enquadra num quadrado com a armação no centro.

uso: python -I tratar_fotos.py <pasta_origem> <pasta_saida> <tamanho> <IMG=nome> ...
"""
import sys, pathlib
import numpy as np
import cv2

TARGET_BG = np.array([228, 233, 236], dtype=np.float32)  # BGR do marfim da loja
KEEP = 0.12  # quanto da luz original fica (um resto de degradê deixa a foto natural)


def background(img):
    """Fundo estimado em baixa resolução: marca a armação (mais escura que o
    entorno, ou com borda forte), apaga e preenche com o fundo vizinho."""
    h, w = img.shape[:2]
    small = cv2.resize(img, (400, int(400 * h / w)), interpolation=cv2.INTER_AREA).astype(np.uint8)
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY).astype(np.float32)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (151, 151))
    closed = cv2.GaussianBlur(cv2.morphologyEx(gray, cv2.MORPH_CLOSE, k), (0, 0), 6)
    dark = gray < closed * 0.9
    edges = cv2.Canny(small, 25, 70) > 0
    mask = (dark | edges).astype(np.uint8) * 255
    # a linha da prateleira é fundo: não entra na máscara se for só borda horizontal longa
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(mask)
    keep = np.zeros_like(mask)
    for i in range(1, n):
        x, y, bw, bh, area = stats[i]
        if area > 30:
            keep[lab == i] = 255
    keep = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    filled = cv2.inpaint(small, keep, 9, cv2.INPAINT_TELEA)
    bg = cv2.GaussianBlur(filled.astype(np.float32), (0, 0), 7)
    return cv2.resize(bg, (w, h), interpolation=cv2.INTER_CUBIC)


def frame_box(img):
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 30, 90)
    h, w = gray.shape
    band = edges[int(h * 0.25):int(h * 0.8)].astype(np.float32) / 255
    rows = np.convolve(band.sum(axis=1), np.ones(25) / 25, mode="same")
    ry = np.where(rows > rows.max() * 0.15)[0]
    if not len(ry):
        return h // 2
    return int((ry[0] + ry[-1]) / 2 + h * 0.25)


def process(path, out_path, size):
    img = cv2.imdecode(np.fromfile(str(path), dtype=np.uint8), cv2.IMREAD_COLOR).astype(np.float32)
    bg = np.maximum(background(img), 8)
    gain = (TARGET_BG / bg) ** (1 - KEEP)
    out = img * gain
    # o fundo vira marfim; tons escuros da armação sobem menos (curva suave nas sombras)
    out = np.clip(out, 0, 255)
    lum = out.mean(axis=2, keepdims=True) / 255
    out = out * (0.94 + 0.06 * lum)
    out = np.clip(out, 0, 255).astype(np.uint8)

    lab = cv2.cvtColor(out, cv2.COLOR_BGR2LAB)
    lab[..., 0] = cv2.createCLAHE(clipLimit=1.3, tileGridSize=(8, 8)).apply(lab[..., 0])
    out = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
    soft = cv2.GaussianBlur(out, (0, 0), 1.4)
    out = cv2.addWeighted(out, 1.3, soft, -0.3, 0)

    h, w = out.shape[:2]
    cy = frame_box(out)
    side = min(w, h)
    y0 = int(np.clip(cy - side / 2, 0, h - side))
    x0 = (w - side) // 2
    crop = out[y0:y0 + side, x0:x0 + side]
    crop = cv2.resize(crop, (size, size), interpolation=cv2.INTER_AREA)
    ok, buf = cv2.imencode(".jpg", crop, [cv2.IMWRITE_JPEG_QUALITY, 86, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
    buf.tofile(str(out_path))


if __name__ == "__main__":
    src, dst, size = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), int(sys.argv[3])
    dst.mkdir(parents=True, exist_ok=True)
    for pair in sys.argv[4:]:
        name, target = pair.split("=")
        process(src / f"{name}.jpg", dst / f"{target}.jpg", size)
        print(name, "->", target)
