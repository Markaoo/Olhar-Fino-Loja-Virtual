"""Recorta a pessoa da selfie (GrabCut + refinamento por filtro guiado).

uso: python -I recorte_pessoa.py <foto> <saida.png> <parede_branca 1|0> <rosto cx,cy,l,a>
       [<excluir x0,y0,x1,y1>] [<manter cx,cy,rx,ry>]
Valores em fração da foto. Parede branca lisa dá o melhor recorte; com fundo
cheio (0), "excluir" tira outra pessoa e "manter" segura partes do rosto.
A máscara sai com borda suave (cabelo) e a cor da borda é limpa do fundo.
Campanha de 12/2026:
  IMG_2832 1 0.50,0.43,0.35,0.38 | IMG_2836 1 0.49,0.45,0.33,0.40
  IMG_2831 0 0.43,0.45,0.48,0.42 0.80,0.5,1.0,0.72 0.557,0.609,0.05,0.025
  (na 2831 as mãos de quem estava atrás foram apagadas à mão depois)
"""
import sys
import numpy as np
import cv2


def box(x, r):
    return cv2.boxFilter(x, -1, (2 * r + 1, 2 * r + 1), borderType=cv2.BORDER_REFLECT)


def guided(I, p, r, eps):
    """Filtro guiado colorido (He et al.), I em [0,1] HxWx3, p HxW."""
    mean_I = box(I, r)
    mean_p = box(p, r)
    corr_Ip = box(I * p[..., None], r)
    cov_Ip = corr_Ip - mean_I * mean_p[..., None]
    var = np.empty(I.shape[:2] + (3, 3), np.float32)
    for i in range(3):
        for j in range(i, 3):
            v = box(I[..., i] * I[..., j], r) - mean_I[..., i] * mean_I[..., j]
            var[..., i, j] = v
            var[..., j, i] = v
    var += eps * np.eye(3, dtype=np.float32)
    a = np.linalg.solve(var, cov_Ip[..., None])[..., 0]
    b = mean_p - (a * mean_I).sum(-1)
    return (box(a, r) * I).sum(-1) + box(b, r)


def main():
    src, out = sys.argv[1], sys.argv[2]
    white_wall = len(sys.argv) < 4 or sys.argv[3] == "1"
    img = cv2.imdecode(np.fromfile(src, np.uint8), cv2.IMREAD_COLOR)
    H, W = img.shape[:2]
    s = 900 / W
    small = cv2.resize(img, (900, int(H * s)), interpolation=cv2.INTER_AREA)
    h, w = small.shape[:2]

    mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
    if white_wall:
        wall = (hsv[..., 1] < 40) & (hsv[..., 2] > 150)
        mask[wall] = cv2.GC_PR_BGD
        mask[~wall] = cv2.GC_PR_FGD
        # borda de cima e laterais altas: fundo certo
        sure_bg = wall & (cv2.erode(wall.astype(np.uint8), np.ones((25, 25), np.uint8)) > 0)
        mask[sure_bg] = cv2.GC_BGD
    else:
        mask[:, :] = cv2.GC_PR_BGD
        mask[:4, :] = cv2.GC_BGD
        mask[:, :4] = cv2.GC_BGD
        mask[:, -4:] = cv2.GC_BGD

    # rosto (posição informada): centro de certeza
    fcx, fcy, ffw, ffh = (float(v) for v in sys.argv[4].split(","))
    faces = [(int((fcx - ffw / 2) * w), int((fcy - ffh / 2) * h), int(ffw * w), int(ffh * h))]
    for (x, y, fw, fh) in faces[:1]:
        cx, cy = x + fw // 2, y + fh // 2
        cv2.ellipse(mask, (cx, cy + fh // 10), (int(fw * 0.32), int(fh * 0.4)), 0, 0, 360, cv2.GC_FGD, -1)
        if not white_wall:
            # fora da silhueta provável (cabeça + pescoço + ombros) é fundo certo
            prior = np.zeros((h, w), np.uint8)
            cv2.ellipse(prior, (cx, cy - int(fh * 0.08)), (int(fw * 0.68), int(fh * 0.66)), 0, 0, 360, 1, -1)
            chin = cy + int(fh * 0.45)
            neck = np.array([[cx - int(fw * 0.42), cy], [cx + int(fw * 0.42), cy],
                             [cx + int(fw * 0.55), chin + int(fh * 0.08)], [w - 1, chin + int(fh * 0.22)], [w - 1, h - 1],
                             [0, h - 1], [0, chin + int(fh * 0.22)], [cx - int(fw * 0.55), chin + int(fh * 0.08)]], np.int32)
            cv2.fillPoly(prior, [neck], 1)
            if len(sys.argv) > 5:
                ex0, ey0, ex1, ey1 = (float(v) for v in sys.argv[5].split(","))
                prior[int(ey0 * h):int(ey1 * h), int(ex0 * w):int(ex1 * w)] = 0
            mask[prior == 0] = cv2.GC_BGD
            mask[(prior == 1)] = cv2.GC_PR_FGD
            # bordas de cor forte longe do rosto (logos) ficam como fundo provável
            sat = (hsv[..., 1] > 90) & (hsv[..., 2] > 90)
            far = np.hypot(*np.meshgrid(np.arange(w) - cx, np.arange(h) - cy)) > fw * 0.75
            mask[(prior == 1) & sat & far] = cv2.GC_PR_BGD
            # acima dos olhos nada saturado é da pessoa
            yy = np.arange(h)[:, None] * np.ones((1, w))
            above = yy < cy - fh * 0.12
            mask[above & (hsv[..., 1] > 110) & (hsv[..., 2] > 80)] = cv2.GC_BGD
        print("rosto", x, y, fw, fh)
    # camiseta preta embaixo: pessoa certa
    dark = (hsv[..., 2] < 60)
    dark[: int(h * 0.65)] = False
    mask[dark & (mask != cv2.GC_BGD)] = cv2.GC_FGD
    # pedaços do rosto que o fundo confunde (boca de perfil): pessoa certa
    if len(sys.argv) > 6:
        ex, ey, erx, ery = (float(v) for v in sys.argv[6].split(","))
        cv2.ellipse(mask, (int(ex * w), int(ey * h)), (int(erx * w), int(ery * h)), 0, 0, 360, cv2.GC_FGD, -1)

    bgd = np.zeros((1, 65), np.float64)
    fgd = np.zeros((1, 65), np.float64)
    cv2.grabCut(small, mask, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
    m = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
    # só o maior pedaço ligado à pessoa
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    if n > 1:
        k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        m = (lab == k).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    # fecha buracos
    inv = (1 - m).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
    for i in range(1, n):
        x, y, bw, bh, a = st[i]
        if x > 0 and y > 0 and x + bw < w and a < h * w * 0.01:
            m[lab == i] = 1

    # refinamento em resolução média com filtro guiado (cabelo)
    S2 = 1400 / W
    mid = cv2.resize(img, (1400, int(H * S2)), interpolation=cv2.INTER_AREA)
    I = mid.astype(np.float32) / 255
    p = cv2.resize(m.astype(np.float32), (mid.shape[1], mid.shape[0]), interpolation=cv2.INTER_LINEAR)
    p = cv2.GaussianBlur(p, (0, 0), 1.5)
    a = guided(I, p, 10, 1e-4)
    a = np.clip(a, 0, 1)
    # dentro firme, fora zero
    core = cv2.erode((p > 0.5).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    outside = cv2.dilate((p > 0.5).astype(np.uint8), np.ones((15, 15), np.uint8)) == 0
    a[core] = 1
    a[outside] = 0
    a = np.clip((a - 0.08) / 0.84, 0, 1)
    A = cv2.resize(a, (W, H), interpolation=cv2.INTER_CUBIC)
    A = np.clip(A, 0, 1)

    # limpa a cor da borda: tira a contribuição do fundo (estimado em volta)
    F = img.astype(np.float32)
    bgmask = (A < 0.02).astype(np.float32)
    k = 61
    bsum = cv2.blur(F * bgmask[..., None], (k, k))
    bcnt = cv2.blur(bgmask, (k, k))[..., None]
    B = np.where(bcnt > 1e-3, bsum / np.maximum(bcnt, 1e-3), F)
    for _ in range(3):
        bcnt2 = cv2.blur((bcnt[..., 0] > 1e-3).astype(np.float32), (k, k))[..., None]
        B = np.where(bcnt > 1e-3, B, cv2.blur(B * (bcnt > 1e-3), (k, k)) / np.maximum(bcnt2, 1e-3))
        bcnt = np.maximum(bcnt, bcnt2)
    edge = (A > 0.02) & (A < 0.98)
    Aa = np.maximum(A, 0.15)[..., None]
    Fc = np.clip((F - (1 - Aa) * B) / Aa, 0, 255)
    F[edge] = Fc[edge]
    rgba = np.dstack([F.astype(np.uint8), (A * 255).astype(np.uint8)])
    cv2.imencode(".png", rgba)[1].tofile(out)
    print("ok", W, H)


if __name__ == "__main__":
    main()
