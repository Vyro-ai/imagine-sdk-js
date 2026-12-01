// Run with `npm test` after `npm run build`. Uses a fake request client, so no API key
// or network access is needed.
import assert from "node:assert/strict";
import { test } from "node:test";

import { client, Status } from "../dist/index.modern.mjs";

const fakeClient = (status, body, contentType) => ({
  fetch: async () => ({
    status,
    data: new Response(body, { status, headers: { "content-type": contentType } }),
  }),
});

test("JSON error body is returned as the error", async () => {
  const body = JSON.stringify({ code: 1100, error: "unsupported style_id", details: [] });
  const res = await client("key", { client: fakeClient(400, body, "application/json") }).generations("a cat");

  assert.equal(res.status(), Status.BAD_REQUEST);
  assert.equal(res.data(), null);
  assert.deepEqual(res.errorOrThrow(), { code: 1100, error: "unsupported style_id", details: [] });
});

test("HTML error page does not crash and keeps the page text", async () => {
  const html = "<html><body>502 Bad Gateway</body></html>";
  const res = await client("key", { client: fakeClient(502, html, "text/html") }).generations("a cat");

  assert.equal(res.status(), 502);
  assert.deepEqual(res.errorOrThrow(), { code: 502, error: html, details: [] });
});

test("empty error body does not crash", async () => {
  const res = await client("key", { client: fakeClient(504, "", "text/plain") }).generations("a cat");

  assert.equal(res.status(), 504);
  assert.equal(res.errorOrThrow().code, 504);
});

test("every feature handles a non-JSON error", async () => {
  const c = client("key", { client: fakeClient(502, "Bad Gateway", "text/plain") });
  const img = new Blob([new Uint8Array([1])], { type: "image/png" });

  const results = await Promise.all([
    c.generations("a cat"),
    c.variations("a cat", img),
    c.remix("a cat", img),
    c.upscale(img),
    c.inpaint("a cat", img, img, {}),
  ]);

  for (const res of results) {
    assert.equal(res.status(), 502);
    assert.equal(res.errorOrThrow().error, "Bad Gateway");
  }
});
