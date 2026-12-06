"""Padroniza fotos de armações: fundo na mesma cor, brilho igual, quadrado 1000x1000 centrado.

uso: python -I padronizar_fotos.py <pasta_origem> <pasta_saida> <IMG=slug-n> ...
"""
import sys, pathlib
import numpy as np
import cv2

TARGET_BG = np.array([236, 233, 228], dtype=np.float32)  # RGB marfim neutro (bem claro)
OUT = 1000  # quadrado
ZOOM = 1.02


def background_sample(img):
    h, w = img.shape[:2]
    # faixa de cima (parede) e de baixo (prateleira), longe do centro
    top = img[int(h * 0.04):int(h * 0.16), int(w * 0.25):int(w * 0.75)]
    bottom = img[int(h * 0.86):int(h * 0.96), int(w * 0.2):int(w * 0.8)]
    return np.median(np.concatenate([top.reshape(-1, 3), bottom.reshape(-1, 3)]), axis=0)


def frame_bbox(img):
    gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blur, 40, 110)
    h, w = gray.shape
    # ignora as faixas de cima/baixo (quinas da caixa de luz)
    band = edges[int(h * 0.2):int(h * 0.9)].astype(np.float32) / 255
    rows = band.sum(axis=1)
    cols = band.sum(axis=0)
    rows = np.convolve(rows, np.ones(15) / 15, mode="same")
    cols = np.convolve(cols, np.ones(15) / 15, mode="same")
    ry = np.where(rows > rows.max() * 0.12)[0]
    cx = np.where(cols > cols.max() * 0.06)[0]
    if not len(ry) or not len(cx):
        return 0, 0, w, h
    y0, y1 = ry[0] + int(h * 0.2), ry[-1] + int(h * 0.2)
    return int(cx[0]), int(y0), int(cx[-1]), int(y1)


def process(path, out_path):
    bgr = cv2.imdecode(np.fromfile(str(path), dtype=np.uint8), cv2.IMREAD_COLOR)
    img = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32)

    # 1) balanço de branco + exposição: leva o fundo à cor-alvo
    bg = background_sample(img)
    img = img * (TARGET_BG / np.maximum(bg, 1))

    # 2) clareia só o fundo (tons claros e pouco saturados), mantendo a armação
    hsv = cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    v, s = hsv[..., 2] / 255, hsv[..., 1] / 255
    mask = np.clip((v - 0.55) / 0.3, 0, 1) * np.clip((0.22 - s) / 0.22, 0, 1)
    mask = cv2.GaussianBlur(mask, (0, 0), 6)[..., None]
    img = img * (1 - mask) + (img * 0.6 + TARGET_BG * 0.4) * mask

    img = np.clip(img, 0, 255).astype(np.uint8)

    # 3) contraste local suave + nitidez
    lab = cv2.cvtColor(img, cv2.COLOR_RGB2LAB)
    l = cv2.createCLAHE(clipLimit=1.4, tileGridSize=(8, 8)).apply(lab[..., 0])
    lab[..., 0] = l
    img = cv2.cvtColor(lab, cv2.COLOR_LAB2RGB)
    soft = cv2.GaussianBlur(img, (0, 0), 1.2)
    img = cv2.addWeighted(img, 1.35, soft, -0.35, 0)

    # 4) enquadramento: quadrado, zoom leve (tira cantos escuros) e armação
    #    centrada na vertical dentro da folga que o zoom permite
    h, w = img.shape[:2]
    x0, y0, x1, y1 = frame_bbox(img)
    scale = ZOOM * OUT / w
    slack = (scale * h - OUT) / 2
    shift = np.clip((h / 2 - (y0 + y1) / 2) * scale, -slack, slack)
    M = np.float32([[scale, 0, OUT / 2 - w / 2 * scale], [0, scale, OUT / 2 - h / 2 * scale + shift]])
    out = cv2.warpAffine(img, M, (OUT, OUT), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)

    cv2.imencode(".jpg", cv2.cvtColor(out, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 86, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])[1].tofile(str(out_path))
    return (x0, y0, x1, y1), scale


if __name__ == "__main__":
    src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    dst.mkdir(parents=True, exist_ok=True)
    for pair in sys.argv[3:]:
        name, slug = pair.split("=")
        box, sc = process(src / f"{name}.jpg", dst / f"{slug}.jpg")
        print(f"{name} -> {slug}.jpg bbox={box} scale={sc:.2f}")
