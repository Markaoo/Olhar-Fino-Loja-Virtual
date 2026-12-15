import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { captureFrame } from "../src/lib/frame-photo.ts";

test("cópia vem da cor escolhida e não busca imagens externas", async (t) => {
  const base = "https://loja.example";
  const original = process.env.SUPABASE_URL;
  process.env.SUPABASE_URL = base;
  t.after(() => {
    if (original) process.env.SUPABASE_URL = original;
    else delete process.env.SUPABASE_URL;
  });
  const url = base + "/storage/v1/object/public/produtos/azul.jpg";
  const png = await sharp({ create: { width: 1200, height: 800, channels: 3, background: "blue" } }).png().toBuffer();
  const mocked = t.mock.method(globalThis, "fetch", async (src, options) => {
    assert.equal(String(src), url);
    assert.equal(options.redirect, "error");
    return new Response(png);
  });
  await assert.rejects(captureFrame({ images: ["https://outra.example/azul.jpg"] }));
  await assert.rejects(captureFrame({ images: [base + "/storage/v1/object/public/outro/file.jpg"] }));
  const image = await captureFrame({ images: [url] });
  const metadata = await sharp(Buffer.from(image, "base64")).metadata();
  assert.equal(metadata.format, "jpeg");
  assert.equal(metadata.width, 720);
  assert.equal(mocked.mock.callCount(), 1);
});
