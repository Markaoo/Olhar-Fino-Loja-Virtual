import test from "node:test";
import assert from "node:assert/strict";
import { applyPromo49, promo49Eligible, promo49Open, PROMO49, PROMO49_MS, PROMO49_SLUGS } from "../src/lib/promo49.ts";

const slug = PROMO49_SLUGS[0];
const item = (s, use, price = 14900, category = "grau") => ({
  product: { slug: s, priceCents: price, category },
  config: { use },
  framePriceCents: price,
  totalCents: price + (use === "grau" ? 14999 : 0),
});

test("oferta R$ 49: armação da lista com lente de grau sai por R$ 49", () => {
  const [a] = applyPromo49([item(slug, "grau")], true);
  assert.equal(a.framePriceCents, 4900);
  assert.equal(a.frameListCents, 14900);
  assert.equal(a.totalCents, 4900 + 14999);
  assert.equal(a.promo49, true);
});

test("oferta R$ 49: só armação, sem grau, fora da lista ou de sol ficam no preço normal", () => {
  assert.equal(promo49Eligible(item(slug, "armacao")), false);
  assert.equal(promo49Eligible(item(slug, "sem-grau")), false);
  assert.equal(promo49Eligible(item("petala-gatinho", "grau")), false);
  assert.equal(promo49Eligible(item(slug, "grau", 14900, "sol")), false);
  assert.equal(promo49Eligible(item(slug, "grau", 34900)), false);
});

test("oferta R$ 49: com o relógio parado, nada muda", () => {
  const items = [item(slug, "grau")];
  assert.equal(applyPromo49(items, false), items);
});

test("relógio: 20 minutos, com folga só no servidor", () => {
  const start = 1_000_000;
  const end = start + PROMO49_MS;
  assert.equal(PROMO49_MS, 20 * 60_000);
  assert.equal(promo49Open(end, end - 1), true);
  assert.equal(promo49Open(end, end), false);
  assert.equal(promo49Open(end, end + 60_000, PROMO49.graceMs), true);
  assert.equal(promo49Open(end, end + PROMO49.graceMs, PROMO49.graceMs), false);
  assert.equal(promo49Open(null, start), false);
});
