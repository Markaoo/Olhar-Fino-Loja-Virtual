import { test } from "node:test";
import assert from "node:assert/strict";
import { drawFront, getTryOnAsset, imageReady, tryOnSlugs } from "../src/lib/tryon.ts";

/*
 * Regressão do provador (17/12/2026, Aurora pequena e deslocada no iPhone).
 * A posição da armação é calculada nas unidades do recorte de referência
 * (asset.width × asset.height, onde estão as âncoras das lentes). Se o navegador
 * entregar a imagem com outra dimensão intrínseca (ex.: 1/4 em cada eixo), o
 * desenho tem de continuar ocupando exatamente o recorte de referência.
 */

/** Contexto falso que reproduz a regra do drawImage: sem largura/altura, usa a dimensão intrínseca. */
function fakeContext() {
  const calls = [];
  return {
    calls,
    drawImage(img, dx, dy, dw, dh) {
      calls.push({ x: dx, y: dy, w: dw ?? img.naturalWidth, h: dh ?? img.naturalHeight });
    },
  };
}

test("todas as armações têm recorte com dimensões e âncoras válidas", () => {
  const slugs = tryOnSlugs();
  assert.ok(slugs.length >= 40);
  for (const slug of slugs) {
    const a = getTryOnAsset(slug);
    assert.ok(a.width > 0 && a.height > 0, slug);
    for (const l of a.lenses) assert.ok(l.x > 0 && l.x < a.width && l.y > 0 && l.y < a.height, slug);
  }
});

test("a frente ocupa o recorte de referência mesmo com imagem decodificada menor ou maior", () => {
  for (const slug of tryOnSlugs()) {
    const asset = getTryOnAsset(slug);
    const [a, b] = asset.lenses;
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    // centro do desenho em relação ao ponto médio das lentes, no recorte original
    const center = { x: asset.width / 2 - mid.x, y: asset.height / 2 - mid.y };
    for (const factor of [1, 0.25, 0.5, 2]) {
      const img = { naturalWidth: Math.round(asset.width * factor), naturalHeight: Math.round(asset.height * factor) };
      const ctx = fakeContext();
      drawFront(ctx, img, asset);
      assert.equal(ctx.calls.length, 1);
      const box = ctx.calls[0];
      assert.ok(Math.abs(box.w / asset.width - 1) < 0.01, `${slug} ×${factor}: largura ${box.w}`);
      assert.ok(Math.abs(box.h / asset.height - 1) < 0.01, `${slug} ×${factor}: altura ${box.h}`);
      assert.ok(Math.abs(box.x + box.w / 2 - center.x) <= 1, `${slug} ×${factor}: centro x`);
      assert.ok(Math.abs(box.y + box.h / 2 - center.y) <= 1, `${slug} ×${factor}: centro y`);
    }
  }
});

test("a Aurora reduzida a 225 × 81 volta ao tamanho e ao centro de 900 × 323", () => {
  const asset = getTryOnAsset("aurora-gatinho-fume");
  assert.equal(asset.width, 900);
  assert.equal(asset.height, 323);
  const full = fakeContext();
  drawFront(full, { naturalWidth: 900, naturalHeight: 323 }, asset);
  const small = fakeContext();
  drawFront(small, { naturalWidth: 225, naturalHeight: 81 }, asset);
  assert.deepEqual(small.calls[0], full.calls[0]);
});

test("imagem quebrada ou ainda sem dimensões não é desenhada", () => {
  assert.equal(imageReady({ complete: true, naturalWidth: 0, naturalHeight: 0 }), false); // erro de rede
  assert.equal(imageReady({ complete: false, naturalWidth: 900, naturalHeight: 323 }), false);
  assert.equal(imageReady({ complete: true, naturalWidth: 900, naturalHeight: 323 }), true);
});
