import test from "node:test";
import assert from "node:assert/strict";
import { normalizePhone, parseLead, parseMeta, parseTrack, sourceFrom } from "../src/lib/tracking-rules.ts";
import { biggestDrop, funnelRows, leadMessage } from "../src/lib/funnel.ts";

const ID = "3f2b8c1e-9d4a-4b7e-8a1f-2c3d4e5f6a7b";

test("evento do funil: aceita o válido e descarta o resto", () => {
  const ok = parseTrack({ session: "abc12345xyz", event: "view_product", path: "/produto/aurora?x=1", product: "aurora-gatinho-fume", value: 14900, source: "Facebook", device: "celular" });
  assert.equal(ok.event, "view_product");
  assert.equal(ok.path, "/produto/aurora"); // sem query string
  assert.equal(ok.source, "facebook");
  assert.equal(parseTrack({ session: "abc12345xyz", event: "comprou_tudo" }), null);
  assert.equal(parseTrack({ session: "CURTA", event: "page_view" }), null);
  assert.equal(parseTrack({ session: "abc12345xyz", event: "page_view", value: -5 }).value, undefined);
  assert.equal(parseTrack({ session: "abc12345xyz", event: "page_view", product: "<script>" }).product, undefined);
});

test("engajamento: tempo em segundos e rolagem em %, dentro do limite", () => {
  assert.equal(parseTrack({ session: "abc12345xyz", event: "page_time", value: 42, path: "/" }).value, 42);
  assert.equal(parseTrack({ session: "abc12345xyz", event: "scroll", value: 75, path: "/" }).value, 75);
  assert.equal(parseTrack({ session: "abc12345xyz", event: "scroll", value: 140 }), null);
  assert.equal(parseTrack({ session: "abc12345xyz", event: "page_time", value: 9999 }), null);
  assert.equal(parseTrack({ session: "abc12345xyz", event: "page_time" }), null);
});

test("origem: UTM, fbclid, site de referência e direto", () => {
  assert.deepEqual(sourceFrom("?utm_source=facebook&utm_campaign=v7_teste&utm_content=A", "", "oticasolharfino.com.br"), { source: "facebook", medium: undefined, campaign: "v7_teste", content: "A" });
  assert.equal(sourceFrom("?fbclid=xyz", "", "oticasolharfino.com.br").source, "facebook");
  assert.equal(sourceFrom("", "https://l.instagram.com/", "oticasolharfino.com.br").source, "instagram");
  assert.equal(sourceFrom("", "https://www.google.com.br/", "oticasolharfino.com.br").source, "google");
  assert.equal(sourceFrom("", "https://oticasolharfino.com.br/catalogo", "oticasolharfino.com.br"), null);
  assert.equal(sourceFrom("", "", "oticasolharfino.com.br"), null);
});

test("celular: só celular brasileiro com DDD", () => {
  assert.equal(normalizePhone("(11) 97890-0948"), "11978900948");
  assert.equal(normalizePhone("+55 11 97890-0948"), "11978900948");
  assert.equal(normalizePhone("(11) 3333-4444"), null); // fixo
  assert.equal(normalizePhone("01 97890-0948"), null); // DDD inválido
});

test("lead: precisa de nome e celular; aceita opt-out e conversão", () => {
  const lead = parseLead({ id: ID, name: "  Maria  da Silva ", phone: "(11) 97890-0948", email: "maria@ex.com", cart: [{ name: "Aurora", color: "Fumê", totalCents: 14900 }], total: 14900, step: "endereco" });
  assert.equal(lead.name, "Maria da Silva");
  assert.equal(lead.phone, "11978900948");
  assert.equal(lead.step, "endereco");
  assert.equal(lead.cart.length, 1);
  assert.equal(parseLead({ id: ID, name: "M", phone: "11978900948" }), null);
  assert.equal(parseLead({ id: ID, name: "Maria", phone: "1133334444" }), null);
  assert.equal(parseLead({ id: "nao-e-uuid", name: "Maria", phone: "11978900948" }), null);
  assert.deepEqual(parseLead({ id: ID, optout: true }), { optout: true, id: ID });
  assert.deepEqual(parseLead({ id: ID, ref: "OF261217-AB2CD" }), { convert: true, id: ID, ref: "OF261217-AB2CD" });
  assert.equal(parseLead({ id: ID, name: "Maria", phone: "11978900948", email: "nao é email" }).email, undefined);
});

test("funil: porcentagens e maior perda", () => {
  const rows = funnelRows({ page_view: 200, view_product: 120, add_to_cart: 30, begin_checkout: 20, lead: 12, submit_checkout: 8, order_created: 6, purchase: 4 });
  assert.equal(rows[0].fromPrev, null);
  assert.equal(rows[1].fromPrev, 60);
  assert.equal(rows[2].fromPrev, 25);
  assert.equal(rows[7].fromTop, 2);
  assert.equal(biggestDrop(rows).key, "add_to_cart");
  // Com pouca gente na etapa anterior, não aponta perda (ruído).
  assert.equal(biggestDrop(funnelRows({ page_view: 3, view_product: 0 })), null);
});

test("mensagem do WhatsApp para o lead não promete nada", () => {
  const msg = leadMessage("Maria da Silva", [{ name: "Aurora" }]);
  assert.match(msg, /^Olá, Maria!/);
  assert.match(msg, /Aurora/);
  assert.doesNotMatch(msg, /garantia|prazo|desconto|grátis/i);
});

test("parte da Meta (API de Conversões): limpa a url e confere os ids", () => {
  const ok = parseMeta({ id: "view_product-abc123def456", url: "https://oticasolharfino.com.br/produto/aurora?fbclid=x", fbc: "fb.1.1766100000000.IwAR123abc", fbp: "fb.1.1766100000000.123456", numItems: 2 });
  assert.equal(ok.url, "https://oticasolharfino.com.br/produto/aurora"); // sem query string
  assert.equal(ok.fbc, "fb.1.1766100000000.IwAR123abc");
  assert.equal(ok.numItems, 2);
  assert.equal(parseMeta({ id: "x" }), null); // id curto
  assert.equal(parseMeta(undefined), null);
  const ruim = parseMeta({ id: "page_view-abcdef", url: "javascript:alert(1)", fbc: "<script>", fbp: "nada" });
  assert.equal(ruim.url, undefined);
  assert.equal(ruim.fbc, undefined);
  assert.equal(ruim.fbp, undefined);
});
