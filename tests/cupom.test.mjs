import test from "node:test";
import assert from "node:assert/strict";
import { applyCoupon, findCoupon, PAIR_COUPON, FIRST_PURCHASE_COUPON } from "../src/lib/coupon.ts";

// Item já com a promoção "leve duas" (armação R$ 99) e lente de R$ 149,99.
const item = (slug, use, frame = 9900, list = 14900) => ({
  product: { slug, priceCents: list },
  config: { use },
  framePriceCents: frame,
  frameListCents: frame !== list ? list : undefined,
  totalCents: frame + (use === "grau" ? 14999 : 0),
});

test("Cupons: PRIMEIRACOMPRA em qualquer escrita; DUPLA99 fora do ar desde 20/12", () => {
  assert.equal(findCoupon(" primeira-compra ")?.code, "PRIMEIRACOMPRA");
  assert.equal(findCoupon("DUPLA99"), null);
  assert.equal(findCoupon("NADA"), null);
});

test("PRIMEIRACOMPRA não desconta item da oferta R$ 49", () => {
  const promo = { ...item("a", "grau", 4900), promo49: true };
  const only = applyCoupon(FIRST_PURCHASE_COUPON, [promo]);
  assert.equal(only.ok, false);
  const mixed = applyCoupon(FIRST_PURCHASE_COUPON, [promo, item("b", "armacao", 14900)]);
  assert.ok(mixed.ok);
  assert.equal(mixed.discountCents, 1490);
  assert.equal(mixed.items[0].totalCents, promo.totalCents);
  assert.equal(mixed.items[1].totalCents, 14900 - 1490);
});

test("DUPLA99: dois óculos de grau, armações por R$ 49,50 cada", () => {
  const items = [item("a", "grau"), item("b", "grau")];
  const r = applyCoupon(PAIR_COUPON, items);
  assert.ok(r.ok);
  assert.equal(r.discountCents, (9900 - 4950) * 2);
  assert.deepEqual(r.items.map((i) => i.framePriceCents), [4950, 4950]);
  assert.equal(r.items.reduce((s, i) => s + i.totalCents, 0), 4950 * 2 + 14999 * 2);
});

test("DUPLA99: sem a promoção das armações, desconta a partir de R$ 149", () => {
  const r = applyCoupon(PAIR_COUPON, [item("a", "grau", 14900), item("b", "grau", 14900)]);
  assert.ok(r.ok);
  assert.equal(r.discountCents, (14900 - 4950) * 2);
});

test("DUPLA99: só armação ou um óculos de grau não vale", () => {
  const one = applyCoupon(PAIR_COUPON, [item("a", "grau"), item("b", "armacao")]);
  assert.equal(one.ok, false);
  assert.match(one.error, /Falta 1/);
  assert.equal(applyCoupon(PAIR_COUPON, [item("a", "armacao"), item("b", "armacao")]).ok, false);
  assert.equal(applyCoupon(PAIR_COUPON, [item("a", "sem-grau"), item("b", "leitura")]).ok, false);
});

test("DUPLA99: armação de outro preço e a de teste ficam de fora", () => {
  const r = applyCoupon(PAIR_COUPON, [item("a", "grau"), item("b", "grau"), item("sol", "grau", 34900, 34900), item("produto-teste-1-real", "grau", 100, 100)]);
  assert.ok(r.ok);
  assert.equal(r.discountCents, (9900 - 4950) * 2);
});

test("PRIMEIRACOMPRA continua 10% no pedido", () => {
  const items = [item("a", "grau"), item("b", "armacao")];
  const r = applyCoupon(FIRST_PURCHASE_COUPON, items);
  assert.ok(r.ok);
  assert.equal(r.discountCents, Math.round((24899 + 9900) * 0.1));
  assert.equal(r.items.reduce((s, i) => s + i.totalCents, 0), 24899 + 9900 - r.discountCents);
});
