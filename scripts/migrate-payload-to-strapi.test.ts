import { test } from "node:test";
import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  mapPainPointRow,
  mapAwarenessModuleRow,
  mapDeepDiveRow,
  mapTestimonialRow,
  mapFaqRow,
  mapFooterRow,
  mapSiteSettingRow,
  mapAboutRow,
  isAlreadyMigrated,
  testimonialDedupeKey,
  isTestimonialAlreadyMigrated,
  isGlobalAlreadyMigrated,
  summarizeOutcomes,
  hasFailures,
  assertAboutPhotoMigrated,
  readSingleType,
  StrapiHttpError,
} from "./migrate-payload-to-strapi.ts";
import { lexicalToStrapiBlocks } from "../lib/migration/lexical-to-strapi-blocks.ts";

const lexicalFixture = {
  root: {
    children: [
      { type: "paragraph", children: [{ text: "Kids melt down for a reason." }] },
      {
        type: "list",
        children: [
          { children: [{ text: "Name the feeling" }] },
          { children: [{ text: "Stay calm" }] },
        ],
      },
    ],
  },
};

// ── PainPoint ────────────────────────────────────────────────────────────────

test("mapPainPointRow produces a Strapi-shaped payload with Blocks rich text", () => {
  const row = {
    slug: "meltdowns",
    tag: "Behavior",
    title: "My kid melts down over everything",
    card_teaser: "Quick teaser",
    headline: "It's not manipulation",
    icon: "Flame",
    featured: true,
    intro: "An intro paragraph.",
    example_scenario: "At the grocery store...",
    what_happening: lexicalFixture,
    backfires: [{ title: "Yelling", body: "Escalates things." }],
    tries: [{ title: "Name it", details: "Say what you see." }],
    support: "Support copy.",
    crisis: false,
    deep_dive_href: "/docs/de-escalation-crisis-planning",
    deep_dive_label: "De-escalation deep dive",
    related: [{ href: "/common-pain-points/wontlisten", label: "My kid won't listen" }],
  };

  const result = mapPainPointRow(row);

  assert.equal(result.slug, "meltdowns");
  assert.equal(result.tag, "Behavior");
  assert.equal(result.title, "My kid melts down over everything");
  assert.equal(result.featured, true);
  assert.deepEqual(result.whatHappening, lexicalToStrapiBlocks(lexicalFixture));
  assert.deepEqual(result.backfires, [{ title: "Yelling", body: "Escalates things." }]);
  assert.deepEqual(result.tries, [{ title: "Name it", details: "Say what you see." }]);
  assert.deepEqual(result.deepDive, {
    href: "/docs/de-escalation-crisis-planning",
    label: "De-escalation deep dive",
  });
  assert.deepEqual(result.related, [
    { href: "/common-pain-points/wontlisten", label: "My kid won't listen" },
  ]);
});

test("mapPainPointRow handles every optional field being null", () => {
  const row = {
    slug: "x",
    tag: "t",
    title: "ti",
    card_teaser: null,
    headline: null,
    icon: "Flame",
    featured: null,
    intro: "required intro",
    example_scenario: null,
    what_happening: null,
    backfires: [],
    tries: [],
    support: null,
    crisis: null,
    deep_dive_href: null,
    deep_dive_label: null,
    related: [],
  };

  assert.doesNotThrow(() => mapPainPointRow(row));
  const result = mapPainPointRow(row);
  assert.equal(result.cardTeaser, null);
  assert.equal(result.headline, null);
  assert.equal(result.exampleScenario, null);
  assert.deepEqual(result.whatHappening, []);
  assert.equal(result.support, null);
  assert.equal(result.deepDive, null);
  assert.deepEqual(result.related, []);
  assert.equal(result.featured, false);
  assert.equal(result.crisis, false);
});

// ── AwarenessModule ──────────────────────────────────────────────────────────

test("mapAwarenessModuleRow produces a Strapi-shaped payload with Blocks rich text in sections", () => {
  const row = {
    slug: "modern",
    tag: "Context",
    title: "Why modern parenting is so hard",
    card_teaser: "teaser",
    headline: "headline",
    icon: "Globe",
    intro: "intro",
    sections: [{ heading: "Section one", body: lexicalFixture }],
    crisis: false,
    deep_dive_href: null,
    deep_dive_label: null,
    related: [{ href: "/docs/modern-parenting", label: "Modern parenting" }],
  };

  const result = mapAwarenessModuleRow(row);

  assert.equal(result.slug, "modern");
  assert.deepEqual(result.sections, [
    { heading: "Section one", body: lexicalToStrapiBlocks(lexicalFixture) },
  ]);
  assert.equal(result.deepDive, null);
  assert.deepEqual(result.related, [{ href: "/docs/modern-parenting", label: "Modern parenting" }]);
});

test("mapAwarenessModuleRow handles every optional field being null", () => {
  const row = {
    slug: "mentalhealth",
    tag: "t",
    title: "ti",
    card_teaser: null,
    headline: null,
    icon: null,
    intro: null,
    sections: [],
    crisis: null,
    deep_dive_href: null,
    deep_dive_label: null,
    related: [],
  };

  assert.doesNotThrow(() => mapAwarenessModuleRow(row));
  const result = mapAwarenessModuleRow(row);
  assert.equal(result.cardTeaser, null);
  assert.equal(result.icon, null);
  assert.equal(result.intro, null);
  assert.deepEqual(result.sections, []);
  assert.equal(result.crisis, false);
  assert.equal(result.deepDive, null);
});

// ── DeepDive ─────────────────────────────────────────────────────────────────

test("mapDeepDiveRow produces a Strapi-shaped payload with Blocks body", () => {
  const row = {
    slug: "understanding-adhd",
    title: "Understanding ADHD",
    pillar: "stabilize" as const,
    description: "A description",
    body: lexicalFixture,
    noindex: false,
  };

  const result = mapDeepDiveRow(row);

  assert.equal(result.slug, "understanding-adhd");
  assert.equal(result.pillar, "stabilize");
  assert.deepEqual(result.body, lexicalToStrapiBlocks(lexicalFixture));
  assert.equal(result.noindex, false);
});

test("mapDeepDiveRow handles every optional field being null", () => {
  const row = {
    slug: "x",
    title: "ti",
    pillar: "adapt" as const,
    description: null,
    body: null,
    noindex: null,
  };

  assert.doesNotThrow(() => mapDeepDiveRow(row));
  const result = mapDeepDiveRow(row);
  assert.equal(result.description, null);
  assert.deepEqual(result.body, []);
  assert.equal(result.noindex, false);
});

// ── Testimonial ──────────────────────────────────────────────────────────────

test("mapTestimonialRow produces a Strapi-shaped payload", () => {
  const row = { quote: "This changed everything.", attribution: "Mom of 12 yr old boy, RI" };
  const result = mapTestimonialRow(row);
  assert.deepEqual(result, { quote: "This changed everything.", attribution: "Mom of 12 yr old boy, RI" });
});

test("mapTestimonialRow handles a row with no other optional fields to worry about", () => {
  const row = { quote: "q", attribution: "a" };
  assert.doesNotThrow(() => mapTestimonialRow(row));
});

// ── Globals ──────────────────────────────────────────────────────────────────

test("mapFaqRow maps items including a null category", () => {
  const row = {
    items: [
      { question: "What is this?", answer: "Peer support.", category: "what-this-is" },
      { question: "Cost?", answer: "Sliding scale.", category: null },
    ],
  };
  const result = mapFaqRow(row);
  assert.deepEqual(result.items, [
    { question: "What is this?", answer: "Peer support.", category: "what-this-is" },
    { question: "Cost?", answer: "Sliding scale.", category: null },
  ]);
});

test("mapFaqRow handles every optional field being null (no items)", () => {
  const row = { items: [] };
  assert.doesNotThrow(() => mapFaqRow(row));
  assert.deepEqual(mapFaqRow(row).items, []);
});

test("mapFooterRow produces a Strapi-shaped payload", () => {
  const row = { tagline: "Peer support for parents", contact_email: "bobby@example.com", copyright_text: "CPRS copy" };
  const result = mapFooterRow(row);
  assert.deepEqual(result, {
    tagline: "Peer support for parents",
    contactEmail: "bobby@example.com",
    copyrightText: "CPRS copy",
  });
});

test("mapFooterRow handles every optional field being null", () => {
  const row = { tagline: null, contact_email: null, copyright_text: null };
  assert.doesNotThrow(() => mapFooterRow(row));
  const result = mapFooterRow(row);
  assert.equal(result.tagline, null);
  assert.equal(result.contactEmail, null);
  assert.equal(result.copyrightText, null);
});

test("mapSiteSettingRow produces a Strapi-shaped payload", () => {
  const row = { substack_subdomain: "roughlyeducated", cal_com_url: "https://cal.com/bobby-washburn/intro-call" };
  const result = mapSiteSettingRow(row);
  assert.deepEqual(result, {
    substackSubdomain: "roughlyeducated",
    calComUrl: "https://cal.com/bobby-washburn/intro-call",
  });
});

test("mapSiteSettingRow handles every optional field being null", () => {
  const row = { substack_subdomain: null, cal_com_url: null };
  assert.doesNotThrow(() => mapSiteSettingRow(row));
  const result = mapSiteSettingRow(row);
  assert.equal(result.substackSubdomain, null);
  assert.equal(result.calComUrl, null);
});

test("mapAboutRow relinks photo through the old-to-new media id map", () => {
  const row = {
    hero_subhead: "Subhead",
    credential_badge: "CPRS · RI Board Certified",
    photo_id: 7,
    short_about_paragraphs: [{ paragraph: "Paragraph one." }],
    cprs_id: "12345",
    current_role: "Peer Parent Consultant",
    training: "Training text",
    prior: "Prior text",
    also: "Also text",
  };
  const mediaIdMap = { 7: 101 };
  const result = mapAboutRow(row, mediaIdMap);
  assert.equal(result.photo, 101);
  assert.deepEqual(result.shortAboutParagraphs, [{ paragraph: "Paragraph one." }]);
  assert.equal(result.cprsId, "12345");
});

test("mapAboutRow handles every optional field being null, including an unresolved photo", () => {
  const row = {
    hero_subhead: null,
    credential_badge: null,
    photo_id: null,
    short_about_paragraphs: [],
    cprs_id: null,
    current_role: null,
    training: null,
    prior: null,
    also: null,
  };
  assert.doesNotThrow(() => mapAboutRow(row, {}));
  const result = mapAboutRow(row, {});
  assert.equal(result.photo, null);
  assert.equal(result.heroSubhead, null);
  assert.deepEqual(result.shortAboutParagraphs, []);
});

test("mapAboutRow resolves photo to null when the id map has no entry for it", () => {
  const row = {
    hero_subhead: null,
    credential_badge: null,
    photo_id: 999,
    short_about_paragraphs: [],
    cprs_id: null,
    current_role: null,
    training: null,
    prior: null,
    also: null,
  };
  const result = mapAboutRow(row, {});
  assert.equal(result.photo, null);
});

// ── Idempotency ──────────────────────────────────────────────────────────────

test("isAlreadyMigrated returns true when a Strapi entry with the same slug exists", () => {
  const existing = [{ slug: "meltdowns" }];
  assert.equal(isAlreadyMigrated(existing, "meltdowns"), true);
});

test("isAlreadyMigrated returns false when no entry has the same slug", () => {
  const existing = [{ slug: "meltdowns" }];
  assert.equal(isAlreadyMigrated(existing, "screens"), false);
});

test("isAlreadyMigrated returns false for an empty existing list", () => {
  assert.equal(isAlreadyMigrated([], "meltdowns"), false);
});

test("testimonialDedupeKey is stable for the same attribution and quote", () => {
  const a = testimonialDedupeKey("Mom of 12 yr old boy, RI", "This changed everything.");
  const b = testimonialDedupeKey("Mom of 12 yr old boy, RI", "This changed everything.");
  assert.equal(a, b);
});

test("testimonialDedupeKey differs for a different quote", () => {
  const a = testimonialDedupeKey("Mom of 12 yr old boy, RI", "This changed everything.");
  const b = testimonialDedupeKey("Mom of 12 yr old boy, RI", "Something else entirely.");
  assert.notEqual(a, b);
});

test("isTestimonialAlreadyMigrated returns true for a matching attribution+quote pair", () => {
  const existing = [{ attribution: "Mom of 12 yr old boy, RI", quote: "This changed everything." }];
  assert.equal(
    isTestimonialAlreadyMigrated(existing, "Mom of 12 yr old boy, RI", "This changed everything."),
    true,
  );
});

test("isTestimonialAlreadyMigrated returns false when quote differs", () => {
  const existing = [{ attribution: "Mom of 12 yr old boy, RI", quote: "This changed everything." }];
  assert.equal(
    isTestimonialAlreadyMigrated(existing, "Mom of 12 yr old boy, RI", "A different quote."),
    false,
  );
});

test("isGlobalAlreadyMigrated returns true for existing single-type data", () => {
  assert.equal(isGlobalAlreadyMigrated({ id: 1, tagline: "x" }), true);
});

test("isGlobalAlreadyMigrated returns false for null/undefined single-type data", () => {
  assert.equal(isGlobalAlreadyMigrated(null), false);
  assert.equal(isGlobalAlreadyMigrated(undefined), false);
});

// ── Outcome summarizing (used by main()'s per-item try/catch loops) ────────

test("summarizeOutcomes counts created/skipped/failed and lists failures", () => {
  const outcomes = [
    { label: "meltdowns", status: "created" as const },
    { label: "screens", status: "skipped" as const },
    { label: "bedtime", status: "failed" as const, error: "validation error" },
  ];
  const summary = summarizeOutcomes("PainPoints", outcomes);
  assert.match(summary, /^PainPoints: 1 created, 1 already migrated, 1 failed/);
  assert.match(summary, /bedtime \(validation error\)/);
});

test("summarizeOutcomes reports zero failed with no failure line when everything succeeds", () => {
  const outcomes = [
    { label: "meltdowns", status: "created" as const },
    { label: "screens", status: "skipped" as const },
  ];
  const summary = summarizeOutcomes("PainPoints", outcomes);
  assert.equal(summary, "PainPoints: 1 created, 1 already migrated, 0 failed");
});

test("summarizeOutcomes handles an empty outcome list", () => {
  const summary = summarizeOutcomes("Media", []);
  assert.equal(summary, "Media: 0 created, 0 already migrated, 0 failed");
});

test("hasFailures is true only when something failed", () => {
  assert.equal(hasFailures([]), false);
  assert.equal(
    hasFailures([
      { label: "a", status: "created" },
      { label: "b", status: "skipped" },
    ]),
    false,
  );
  assert.equal(hasFailures([{ label: "a", status: "created" }, { label: "b", status: "failed" }]), true);
});

// ── Reading globals from a fresh or existing Strapi ─────────────────────────

for (const singularApiId of ["faq", "footer", "site-setting", "about"]) {
  test(`readSingleType treats a 404 for "${singularApiId}" as not migrated yet`, async () => {
    const paths: string[] = [];
    const existing = await readSingleType(async (path) => {
      paths.push(path);
      throw new StrapiHttpError("Not Found", 404);
    }, singularApiId);
    assert.deepEqual(paths, [`/api/${singularApiId}`]);
    assert.equal(existing, null);
    assert.equal(isGlobalAlreadyMigrated(existing), false);
  });
}

test("readSingleType returns the entry when there is one", async () => {
  const existing = await readSingleType(async () => ({ data: { id: 1 } }), "footer");
  assert.equal(isGlobalAlreadyMigrated(existing), true);
});

test("readSingleType still throws for any other failure", async () => {
  for (const status of [401, 403, 500]) {
    await assert.rejects(
      readSingleType(async () => {
        throw new StrapiHttpError("nope", status);
      }, "faq"),
      { status },
    );
  }
  await assert.rejects(
    readSingleType(async () => {
      throw new TypeError("fetch failed");
    }, "faq"),
    TypeError,
  );
});

// ── About photo ─────────────────────────────────────────────────────────────

test("assertAboutPhotoMigrated throws when About's photo has no Strapi file", () => {
  assert.throws(() => assertAboutPhotoMigrated({ photo_id: 7 }, {}), /media id 7/);
});

test("assertAboutPhotoMigrated allows a migrated photo, or no photo at all", () => {
  assert.doesNotThrow(() => assertAboutPhotoMigrated({ photo_id: 7 }, { 7: 101 }));
  assert.doesNotThrow(() => assertAboutPhotoMigrated({ photo_id: null }, {}));
});

// ── Rich-text issues reach the caller ───────────────────────────────────────

test("mappers pass rich-text conversion issues to onIssue", () => {
  const types: string[] = [];
  mapDeepDiveRow(
    {
      slug: "x",
      title: "t",
      pillar: "adapt",
      description: null,
      body: { root: { children: [{ type: "mystery", children: [{ text: "kept" }] }] } },
      noindex: null,
    },
    { onIssue: (issue) => types.push(issue.type) },
  );
  assert.deepEqual(types, ["mystery"]);
});

// ── Entrypoint ──────────────────────────────────────────────────────────────

// Runs the file the way a person does. main() stops at its env var check,
// before touching Payload or the network, so reaching that message proves the
// "is this the main module" guard matched. This is what broke on Windows.
test("running the script directly calls main()", () => {
  const env = { ...process.env };
  delete env.STRAPI_URL;
  delete env.STRAPI_API_TOKEN;
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(
    process.execPath,
    ["--experimental-strip-types", fileURLToPath(new URL("./migrate-payload-to-strapi.ts", import.meta.url))],
    { env, encoding: "utf8" },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /STRAPI_URL and STRAPI_API_TOKEN are required/);
});
