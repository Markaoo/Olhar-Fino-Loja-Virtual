"""Monta as fotos da campanha a partir das selfies recortadas (sem IA).

Fundo de estúdio pintado (tons quentes da marca), pessoa recortada da selfie real
sem retoque no rosto, armação real do catálogo encaixada pelas pupilas (mesma
conta do provador), sombra da armação no rosto e granulação igual à da foto.
"""
import sys
import json
import pathlib
import numpy as np
import cv2

SCR = pathlib.Path(sys.argv[1])          # scratchpad
ARM = pathlib.Path(sys.argv[2])          # public/provador/armacoes
OLD = pathlib.Path(sys.argv[3])          # public/campanha (atual, para o slogan)
OUT = pathlib.Path(sys.argv[4])

ASSETS = {
    "oceano-retangular-marinho": ((229.2, 142.0), (662.9, 143.4), 70),
    "bossa-browline": ((209.9, 162.6), (674.8, 163.4), 71),
    "eclipse-quadrado-clip-polarizado": ((258.3, 140.1), (650.6, 139.5), 69),
    "seda-quadrado-grafite": ((214.6, 154.3), (629.4, 155.0), 71),
}
PUPILS = {"IMG_2836": ((937, 1394), (1332, 1427)), "IMG_2832": ((897, 1342), (1292, 1375))}


def read(p, flags=cv2.IMREAD_UNCHANGED):
    return cv2.imdecode(np.fromfile(str(p), np.uint8), flags)


def extend_shoulders(person, pad=900):
    """Prolonga a camiseta para os lados, seguindo a linha do ombro (só roupa)."""
    H, W = person.shape[:2]
    out = np.zeros((H, W + 2 * pad, 4), np.uint8)
    out[:, pad:pad + W] = person
    a = person[..., 3]
    for side in (0, 1):
        cols = range(0, 160) if side == 0 else range(W - 160, W)
        xs, ys = [], []
        for x in cols:
            r = np.where(a[1500:, x] > 128)[0]
            if len(r):
                xs.append(x)
                ys.append(1500 + r[0])
        if len(xs) < 20:
            continue
        m, b = np.polyfit(xs, ys, 1)
        edge_x = 0 if side == 0 else W - 1
        y_edge = m * edge_x + b
        # cor da camiseta por linha, tirada da borda da foto
        strip = person[:, :24, :3] if side == 0 else person[:, -24:, :3]
        col = np.median(strip, axis=1).astype(np.float32)
        col = cv2.GaussianBlur(col[:, None, :], (0, 0), 30)[:, 0, :]
        for i in range(pad):
            dist = i + 1
            # o ombro arredonda logo e vira braço, quase vertical
            y0 = y_edge + abs(m) * dist + 0.0035 * dist ** 2
            if y0 >= H:
                break
            yy = np.arange(H)
            alpha = np.clip(yy - y0 + 1.5, 0, 3) / 3
            X = pad - dist if side == 0 else pad + W - 1 + dist
            shade = 1 - 0.25 * (dist / pad)
            out[:, X, :3] = np.clip(col * shade, 0, 255).astype(np.uint8)
            out[:, X, 3] = (alpha * 255).astype(np.uint8)
    rng = np.random.default_rng(3)
    n = rng.normal(0, 2.0, out.shape[:2])
    ext = np.zeros(out.shape[:2], bool)
    ext[:, :pad] = True
    ext[:, pad + W:] = True
    out[..., :3] = np.where(ext[..., None], np.clip(out[..., :3] + n[..., None], 0, 255), out[..., :3]).astype(np.uint8)
    return out, pad


def clean_frame(rgba, dark_acetate=False):
    a = rgba[..., 3]
    if dark_acetate:
        hsv = cv2.cvtColor(rgba[..., :3], cv2.COLOR_BGR2HSV)
        a = np.where((hsv[..., 2] > 185) & (hsv[..., 1] < 50), 0, a).astype(np.uint8)
        body = cv2.morphologyEx((a > 140).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
        a = np.where(cv2.dilate(body, np.ones((5, 5), np.uint8)) > 0, a, 0).astype(np.uint8)
        rgba = rgba.copy()
        rgba[..., 3] = a
    solid = (a > 140).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
    k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    frame = (lab == k).astype(np.uint8)
    keep = cv2.dilate(frame, np.ones((5, 5), np.uint8))
    out = rgba.copy()
    out[..., 3] = (a * keep).astype(np.uint8)
    # lentes: regiões fechadas pela armação
    inv = (1 - frame).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    H, W = a.shape
    holes = [i for i in range(1, n) if st[i, 0] > 0 and st[i, 1] > 0 and st[i, 0] + st[i, 2] < W and st[i, 1] + st[i, 3] < H]
    holes = sorted(holes, key=lambda i: -st[i, cv2.CC_STAT_AREA])[:2]
    lens = np.isin(lab, holes).astype(np.uint8)
    lens = cv2.dilate(lens, np.ones((3, 3), np.uint8))
    # fora da armação (sombra da prateleira, haste aparecendo): só fica a parte de
    # cima larga (ponte, cantos, dobradiças) e uma faixa em volta das lentes
    ys, xs = np.where(lens > 0)
    bx0, bx1, by0, by1 = xs.min(), xs.max(), ys.min(), ys.max()
    keep2 = cv2.dilate(lens, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61)))
    tight = cv2.dilate(lens, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    mid_y = (by0 + by1) // 2
    keep2[mid_y:] = tight[mid_y:]
    upper = np.zeros_like(keep2)
    upper[: int(by0 + (by1 - by0) * 0.35), max(0, bx0 - 70): bx1 + 70] = 1
    out[..., 3] = (out[..., 3] * np.maximum(keep2, upper)).astype(np.uint8)
    # o que sobrou dentro da lente (sombra de haste) sai
    out[..., 3] = np.where(cv2.erode(lens, np.ones((7, 7), np.uint8)) > 0, 0, out[..., 3])
    return out, lens.astype(np.float32)


def lens_layer(lens, sun):
    """Camada RGBA desenhada sobre a lente: reflexo (grau) ou tinta escura (sol)."""
    H, W = lens.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    diag = (xx / W * 0.6 + yy / H * 0.4)
    rgb = np.zeros((H, W, 3), np.float32)
    alpha = np.zeros((H, W), np.float32)
    if sun:
        rgb[:] = (34, 38, 36)  # verde-grafite polarizado (BGR)
        alpha = 0.80 + 0.1 * (1 - yy / H)
    refl = np.clip(1 - diag * 1.8, 0, 1) ** 2
    streak = np.exp(-((xx / W - yy / H * 0.55 - 0.08) ** 2) / 0.0012) * 0.5
    white = (refl * (0.16 if sun else 0.09) + streak * (0.10 if sun else 0.05))
    rgb = rgb * (1 - white[..., None]) + 255 * white[..., None]
    alpha = alpha + white * (1 - alpha)
    alpha *= cv2.GaussianBlur(lens, (0, 0), 1.2)
    return np.dstack([rgb, alpha * 255]).astype(np.float32)


def put_glasses(person, pupils, slug, sun=False, fit=0.88):
    """fit < 1: a selfie de perto aumenta o meio do rosto em relação às laterais;
    sem a correção a armação no tamanho real parece mais larga que a cabeça."""
    (al, ar, center_mm) = ASSETS[slug]
    asset = read(ARM / f"{slug}.webp")
    if asset.shape[2] == 3:
        asset = np.dstack([asset, np.full(asset.shape[:2], 255, np.uint8)])
    asset, lens = clean_frame(asset, dark_acetate=slug in ("oceano-retangular-marinho", "eclipse-quadrado-clip-polarizado"))
    L, R = np.array(pupils[0], float), np.array(pupils[1], float)
    eye = R - L
    ppm = np.hypot(*eye) / 63.0 * fit
    a = np.array(al), np.array(ar)
    av = a[1] - a[0]
    k = center_mm * ppm / np.hypot(*av)
    ang = np.arctan2(eye[1], eye[0]) - np.arctan2(av[1], av[0])
    c, s = np.cos(ang) * k, np.sin(ang) * k
    down = np.array([-np.sin(np.arctan2(eye[1], eye[0])), np.cos(np.arctan2(eye[1], eye[0]))])
    mid_img = (L + R) / 2 + down * 1.5 * ppm
    mid_ast = (a[0] + a[1]) / 2
    M = np.array([[c, -s, 0], [s, c, 0]], float)
    M[:, 2] = mid_img - M[:, :2] @ mid_ast
    H, W = person.shape[:2]
    warp = lambda img, interp=cv2.INTER_CUBIC: cv2.warpAffine(img, M, (W, H), flags=interp, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    fr = warp(asset.astype(np.float32))
    ln = warp(lens_layer(lens, sun))
    fa = np.clip(fr[..., 3] / 255, 0, 1)
    la = np.clip(ln[..., 3] / 255, 0, 1)

    rgb = person[..., :3].astype(np.float32)
    pa = person[..., 3].astype(np.float32) / 255
    # sombra da armação no rosto (luz de cima, um pouco à frente)
    sh = cv2.GaussianBlur(fa, (0, 0), 1.1 * ppm)
    sh = np.roll(sh, int(2.2 * ppm), axis=0)
    rgb *= (1 - 0.38 * sh * pa)[..., None]
    # lente
    rgb = rgb * (1 - la[..., None]) + ln[..., :3] * la[..., None]
    # frente da armação, com um pouco de contraste como no provador
    front = fr[..., :3]
    front = np.clip((front - 128) * 1.08 + 128, 0, 255)
    rgb = rgb * (1 - fa[..., None]) + front * fa[..., None]
    out = person.copy()
    out[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    out[..., 3] = np.maximum(person[..., 3], (np.maximum(fa, la) * 255).astype(np.uint8))
    return out


def backdrop(W, H, light, seed, base=(196, 211, 224), dark=(108, 120, 140)):
    """Fundo de estúdio pintado: manchas suaves, luz num ponto e cantos mais escuros (BGR)."""
    rng = np.random.default_rng(seed)
    noise = np.zeros((H, W), np.float32)
    for scale, amp in ((0.25, 0.55), (0.08, 0.3), (0.03, 0.15)):
        n = rng.standard_normal((max(2, int(H * scale / 10)), max(2, int(W * scale / 10)))).astype(np.float32)
        noise += cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC) * amp
    noise = cv2.GaussianBlur(noise, (0, 0), min(W, H) * 0.02)
    noise /= np.abs(noise).max() + 1e-6
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.hypot((xx - light[0] * W) / W, (yy - light[1] * H) / (H * 1.1))
    t = np.clip(d / 0.9, 0, 1) ** 1.6
    t = np.clip(t + noise * 0.07, 0, 1)
    base = np.array(base, np.float32)
    dark = np.array(dark, np.float32)
    return base * (1 - t[..., None]) + dark * t[..., None]


def grain(img, seed, amt=3.2):
    rng = np.random.default_rng(seed)
    g = rng.standard_normal(img.shape[:2]).astype(np.float32)
    g = cv2.GaussianBlur(g, (0, 0), 0.6) * amt
    return np.clip(img + g[..., None], 0, 255)


def place(canvas, person, scale, top_left):
    p = cv2.resize(person, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA).astype(np.float32)
    H, W = canvas.shape[:2]
    x0, y0 = int(top_left[0]), int(top_left[1])
    ph, pw = p.shape[:2]
    cx0, cy0 = max(0, x0), max(0, y0)
    cx1, cy1 = min(W, x0 + pw), min(H, y0 + ph)
    sub = p[cy0 - y0:cy1 - y0, cx0 - x0:cx1 - x0]
    a = sub[..., 3:] / 255
    # luz de borda suave: o fundo claro "abraça" o contorno, como em estúdio
    canvas[cy0:cy1, cx0:cx1] = canvas[cy0:cy1, cx0:cx1] * (1 - a) + sub[..., :3] * a
    return canvas


def head_top(person):
    a = person[..., 3]
    rows = np.where((a > 128).sum(1) > 20)[0]
    return int(rows[0])


def slogan_mask():
    old = read(OLD / "olhar-fino-desktop-original.webp", cv2.IMREAD_COLOR).astype(np.float32)
    g = cv2.cvtColor(old.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    region = np.zeros_like(g)
    region[265:515, 100:470] = 1
    bgm = cv2.medianBlur(g.astype(np.uint8), 31).astype(np.float32)
    alpha = np.clip((bgm - g - 8) / 60, 0, 1) * region
    color = np.median(old[alpha > 0.8], axis=0)
    return alpha, color


def export(img, path, q=86):
    ok, buf = cv2.imencode(".webp", np.clip(img, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
    buf.tofile(str(path))
    print(path.name, img.shape[1], img.shape[0], len(buf) // 1024, "KB")


def portrait(person, W, H, light, seed, face_frac, cx_frac=0.5, base=None, dark=None):
    """Retrato vertical: cabeça perto do topo, ombros saindo pelas laterais."""
    canvas = backdrop(W, H, light, seed, **({"base": base, "dark": dark} if base else {}))
    pa = person[..., 3]
    top = head_top(person)
    # largura da cabeça na altura dos olhos
    eye_row = top + 620
    cols = np.where(pa[eye_row] > 128)[0]
    face_w = cols[-1] - cols[0]
    s = face_frac * W / face_w
    # a foto tem que chegar até a borda de baixo
    s = max(s, (H - H * 0.1) / (pa.shape[0] - top))
    ext, pad = extend_shoulders(person)
    x = W * cx_frac - (pad + cols[0] + face_w / 2) * s
    y = H * 0.1 - top * s
    canvas = place(canvas, ext, s, (x, y))
    return grain(canvas, seed)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    m = SCR / "modelo"
    p2832 = read(m / "IMG_2832.png")
    p2836 = read(m / "IMG_2836.png")
    p2831 = read(m / "IMG_2831.png")

    hero_p = put_glasses(p2832, PUPILS["IMG_2832"], "oceano-retangular-marinho")
    grau1 = put_glasses(p2836, PUPILS["IMG_2836"], "bossa-browline")
    sol1 = put_glasses(p2836, PUPILS["IMG_2836"], "eclipse-quadrado-clip-polarizado", sun=True)
    sol2 = put_glasses(p2832, PUPILS["IMG_2832"], "eclipse-quadrado-clip-polarizado", sun=True)

    # Banner do computador: 1942x809, slogan à esquerda, pessoa à direita
    W, H = 1942, 809
    hero = backdrop(W, H, (0.55, 0.38), 7)
    s = 0.36
    top = head_top(hero_p)
    ext, pad = extend_shoulders(hero_p)
    face_cx = pad + (PUPILS["IMG_2832"][0][0] + PUPILS["IMG_2832"][1][0]) / 2
    hero = place(hero, ext, s, (W * 0.64 - face_cx * s, 58 - top * s))
    alpha, color = slogan_mask()
    hero = hero * (1 - alpha[..., None]) + color * alpha[..., None]
    hero = grain(hero, 7)
    export(hero, OUT / "olhar-fino-desktop-original.webp", 88)
    export(hero, OUT / "olhar-fino-elegancia.webp", 88)

    # Celular e categorias: 1122x1402
    export(portrait(hero_p, 1122, 1402, (0.5, 0.3), 11, 0.42), OUT / "olhar-fino-mobile.webp")
    export(portrait(grau1, 1122, 1402, (0.45, 0.28), 21, 0.40), OUT / "categoria-grau-1.webp")
    export(portrait(p2831, 1122, 1402, (0.55, 0.3), 22, 0.48, 0.46), OUT / "categoria-grau-2.webp")
    warm = dict(base=(178, 205, 228), dark=(86, 104, 136))
    export(portrait(sol1, 1122, 1402, (0.5, 0.28), 31, 0.40, **warm), OUT / "categoria-sol-1.webp")
    export(portrait(sol2, 1122, 1402, (0.5, 0.28), 32, 0.42, **warm), OUT / "categoria-sol-2.webp")


if __name__ == "__main__":
    main()
