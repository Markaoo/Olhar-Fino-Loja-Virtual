"""Apaga etiquetas e marcações impressas nas lentes de demonstração.
Só mexe dentro de retângulos marcados à mão; fora deles a foto fica igual.
  dark  = texto escuro na lente (mais escuro que a mediana local)
  light = etiqueta branca (mais clara que o fundo em volta)
"""
import sys, pathlib, cv2, numpy as np

OPS = {
    "sumare-giro-1": [("dark", 240, 512, 380, 552)],
    "sumare-giro-2": [("light", 224, 360, 306, 500)],
    "sumare-giro-3": [("light", 356, 400, 427, 534)],
    "sumare-giro-4": [("fill", 510, 280, 614, 372), ("fill", 563, 371, 601, 420)],
    "sumare-giro-5": [("light", 780, 322, 870, 420), ("dark", 585, 465, 695, 525, 9, 9)],
    "pinheiros-giro-1": [("dark", 208, 548, 358, 585), ("dark", 662, 520, 780, 575)],
    "pinheiros-giro-2": [("dark", 270, 540, 365, 620), ("dark", 255, 655, 355, 690)],
    "lapa-giro-1": [("dark", 230, 652, 404, 690, 7, 9)],
    "pompeia-giro-1": [("dark", 188, 628, 350, 684, 9, 9)],
    "aurora-giro-1": [("dark", 174, 616, 338, 678, 9, 9)],
    "anastacio-giro-1": [("dark", 688, 608, 818, 678, 9, 11)],
    "anastacio-giro-2": [("dark", 208, 560, 305, 652), ("dark", 225, 708, 305, 742)],
}

def clean(img, ops):
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    mask = np.zeros(gray.shape, np.uint8)
    fills = []
    for op in ops:
        kind, x0, y0, x1, y1 = op[:5]
        delta = op[5] if len(op) > 5 else 12
        ksize = op[6] if len(op) > 6 else 21  # mediana pequena: só traço fino (letra) sai
        if kind == "dark":
            pad = 20
            ya, yb, xa, xb = max(0, y0 - pad), y1 + pad, max(0, x0 - pad), x1 + pad
            reg = gray[ya:yb, xa:xb].astype(np.uint8)
            med = cv2.medianBlur(reg, ksize).astype(np.float32)
            m = (reg.astype(np.float32) < med - delta).astype(np.uint8)
            sub = np.zeros_like(m)
            sub[y0 - ya:y1 - ya, x0 - xa:x1 - xa] = 1
            m = m * sub
            m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5) if ksize > 11 else (4, 4)))
            mask[ya:yb, xa:xb] |= m * 255
        elif kind == "fill":
            m = np.ones((y1 - y0, x1 - x0), np.uint8)
            mask[y0:y1, x0:x1] |= m * 255
            fills.append((x0, y0, x1, y1, m))
        else:
            ring = gray[max(0, y0 - 14):y1 + 14, max(0, x0 - 14):x1 + 14].copy()
            inner = np.zeros(ring.shape, bool)
            inner[14:14 + (y1 - y0), 14:14 + (x1 - x0)] = True
            base = np.median(ring[~inner])
            reg = gray[y0:y1, x0:x1]
            m = (reg > base + 10).astype(np.uint8)
            m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
            m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
            mask[y0:y1, x0:x1] |= m * 255
            fills.append((x0, y0, x1, y1, m))
    out = cv2.inpaint(img, mask, 7, cv2.INPAINT_TELEA)
    # etiqueta branca: preenche cada linha ligando o fundo da esquerda ao da direita
    # (o fundo da caixa de luz muda na vertical; assim nada "escorre" da haste)
    for x0, y0, x1, y1, m in fills:
        f = img.astype(np.float32)
        for r in range(y1 - y0):
            cols = np.where(m[r] > 0)[0]
            if not len(cols):
                continue
            a, b = x0 + cols[0] - 1, x0 + cols[-1] + 1
            left = np.median(f[y0 + r, max(0, a - 5):a + 1], axis=0)
            right = np.median(f[y0 + r, b:b + 6], axis=0)
            t = np.linspace(0, 1, b - a + 1)[:, None]
            out[y0 + r, a:b + 1] = (left * (1 - t) + right * t).astype(np.uint8)
        out[y0:y1, x0:x1] = cv2.GaussianBlur(out[y0:y1, x0:x1], (0, 0), 1.2) * (m[..., None] > 0) + out[y0:y1, x0:x1] * (m[..., None] == 0)
    # devolve o grão da foto na área preenchida, para não ficar "lisa"
    rng = np.random.default_rng(7)
    noise = rng.normal(0, 2.2, img.shape).astype(np.float32)
    soft = cv2.GaussianBlur(mask, (0, 0), 2).astype(np.float32)[..., None] / 255
    out = np.clip(out.astype(np.float32) + noise * soft, 0, 255).astype(np.uint8)
    return out, mask

if __name__ == "__main__":
    src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    for name, ops in OPS.items():
        img = cv2.imdecode(np.fromfile(str(src / f"{name}.jpg"), np.uint8), 1)
        out, mask = clean(img, ops)
        cv2.imencode(".jpg", out, [cv2.IMWRITE_JPEG_QUALITY, 90])[1].tofile(str(dst / f"{name}.jpg"))
        cv2.imencode(".png", mask)[1].tofile(str(dst / f"{name}-mask.png"))
        print(name, int((mask > 0).sum()))





