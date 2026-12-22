import test from "node:test";
import assert from "node:assert/strict";
import { lensLines, lensTotal, productionDays, treatmentOptions } from "../src/lib/lenses.ts";

const ids = (lensId) => treatmentOptions(lensId).map((o) => o.id);

test("sem tratamento: Basic fecha no preço anunciado e aparece no pedido", () => {
  const config = { use: "grau", lensId: "lente-basic", treatmentId: "sem-tratamento", prescriptionMethod: "whatsapp" };
  assert.equal(lensTotal(config), 14999);
  assert.deepEqual(lensLines(config).map((l) => l.label), ["Lente Basic", "Sem tratamento"]);
  assert.deepEqual(productionDays(config), [5, 7]);
});

test("sem tratamento: só nas lentes que cobram o tratamento, e por último", () => {
  for (const id of ["lente-basic", "lente-plus", undefined]) assert.equal(ids(id).at(-1), "sem-tratamento");
  for (const id of ["lente-premium", "multifocal"]) assert.equal(ids(id).includes("sem-tratamento"), false);
});

test("tratamento pago continua somando", () => {
  assert.equal(lensTotal({ use: "grau", lensId: "lente-basic", treatmentId: "antirreflexo" }), 14999 + 1990);
});
