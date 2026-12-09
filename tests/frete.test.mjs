import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteShipping, rankShipping } from '../src/lib/melhor-envio.ts';

const service = (id, price, days) => ({ id, company: { name: 'Transportadora' }, name: 'Modalidade ' + id, price, delivery_time: days });

test('considera personalizações, empates e serviços indisponíveis', () => {
  const result = rankShipping([
    service(1, '25.00', 5), { ...service(2, 40, 4), custom_price: '25.00' },
    service(3, 60, 1), { ...service(4, 50, 4), custom_delivery_time: 1 },
    { ...service(5, 1, 0), error: 'CEP indisponível' }, service(6, null, 0),
  ]);
  assert.equal(result.cheapest.id, '2');
  assert.equal(result.fastest.id, '4');
  assert.equal(result.cheapest.priceCents, 2500);
  assert.equal(rankShipping([]), null);
  const single = rankShipping([service(7, '15.50', 2)]);
  assert.deepEqual(single.cheapest, single.fastest);
  assert.equal(rankShipping(service(32, '31.28', 7)).cheapest.id, '32');
  assert.equal(rankShipping({ ...service(32, null, 0), error: 'Indisponível' }), null);
  assert.throws(() => rankShipping({ message: 'Unauthenticated.' }));
});

test('cota cada pacote, transmite somente dados de frete e trata falha do serviço', async t => {
  const config = { token: 'teste', origin: '05073010', email: 'teste@example.com', parcel: { width: 16, length: 20, height: 7, weight: 0.4 }, url: 'https://sandbox.melhorenvio.com.br' };
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, config.url + '/api/v2/me/shipment/calculate');
    assert.equal(options.headers.Authorization, 'Bearer teste');
    const body = JSON.parse(options.body);
    assert.deepEqual(body, { from: { postal_code: config.origin }, to: { postal_code: '01310100' }, volumes: [ { ...config.parcel, insurance: 149.9 }, { ...config.parcel, insurance: 300 } ] });
    return Response.json([service(8, 20, 4)]);
  });
  const quote = await quoteShipping(config, '01310100', [14990, 30000]);
  assert.equal(quote.cheapest.id, '8');
  mock.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  await assert.rejects(quoteShipping(config, '01310100', [14990]));
});
