import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { absoluteMediaUrl, getStrapiClient, StrapiRequestError } from "./strapi-client.ts";

const BASE = "https://cms.example.com";
const realFetch = globalThis.fetch;
let calls: { url: string; init: RequestInit }[] = [];

function respondWith(body: unknown, status = 200) {
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
}

beforeEach(() => {
  calls = [];
  process.env.STRAPI_URL = BASE;
  process.env.STRAPI_API_TOKEN = "test-token";
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("requests are cached with a revalidate time and carry a timeout signal", async () => {
  respondWith({ data: [] });
  await getStrapiClient().find("long-guides");
  const { init } = calls[0];
  assert.equal(init.next?.revalidate, 60);
  assert.equal(init.cache, undefined);
  assert.ok(init.signal instanceof AbortSignal);
});

test("serializes sort, fields and $in filters into Strapi's query format", async () => {
  respondWith({ data: [{ slug: "adhd" }] });
  const docs = await getStrapiClient().find("long-guides", {
    fields: ["slug", "title"],
    filters: { slug: { $in: ["adhd", "values"] } },
    sort: "createdAt:desc",
  });
  assert.deepEqual(docs, [{ slug: "adhd" }]);
  assert.equal(
    decodeURIComponent(calls[0].url),
    `${BASE}/api/long-guides?fields[0]=slug&fields[1]=title` +
      "&filters[slug][$in][0]=adhd&filters[slug][$in][1]=values&sort=createdAt:desc",
  );
});

test("a failed request throws an error carrying the status", async () => {
  respondWith({ error: "Not Found" }, 404);
  await assert.rejects(
    getStrapiClient().findOne("about"),
    (error) => error instanceof StrapiRequestError && error.status === 404,
  );
});

test("absoluteMediaUrl points a relative upload at Strapi", () => {
  assert.equal(absoluteMediaUrl("/uploads/photo_1.jpg", BASE), `${BASE}/uploads/photo_1.jpg`);
  assert.equal(absoluteMediaUrl("/uploads/photo_1.jpg", `${BASE}/`), `${BASE}/uploads/photo_1.jpg`);
});

test("absoluteMediaUrl leaves an absolute URL alone", () => {
  const url = "https://bucket.s3.amazonaws.com/photo_1.jpg";
  assert.equal(absoluteMediaUrl(url, BASE), url);
});
