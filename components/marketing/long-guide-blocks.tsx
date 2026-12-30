import type { TocHeading } from "@/lib/blocks-toc";

const LEVEL_CLASSES: Record<number, string> = {
  1: "font-heading text-3xl font-medium mt-10 mb-4",
  2: "font-heading text-2xl font-medium mt-10 mb-4",
  3: "font-heading text-xl font-medium mt-8 mb-3",
  4: "font-heading text-lg font-medium mt-6 mb-2",
  5: "font-heading text-base font-semibold mt-6 mb-2",
  6: "font-heading text-base font-semibold mt-6 mb-2",
};

// A custom "heading" renderer for <BlocksRenderer blocks={...}>, so Strapi
// Blocks headings (1) render visually distinct from body text - today they
// render as plain unstyled text, confirmed on /parent-guides/long/co-parenting
// - and (2) carry the same anchor ids the in-page TOC links to.
//
// BlocksRenderer gives each heading instance only its rendered children
// (already React nodes, not plain text), so there's no text to slugify at
// render time. Instead, headings() is called once per page render and
// returns a component that consumes the precomputed `headings` array (from
// lib/blocks-toc.ts, walked over the same raw body) in order via a closure
// counter - safe because BlocksRenderer renders its content array
// synchronously, top to bottom, in one pass, so the Nth heading block it
// instantiates is always the Nth entry in `headings`.
export function makeHeadingBlock(headings: TocHeading[]) {
  let index = 0;
  return function HeadingBlock({
    level,
    children,
  }: {
    level: 1 | 2 | 3 | 4 | 5 | 6;
    children?: React.ReactNode;
  }) {
    const id = headings[index]?.id;
    index += 1;
    const Tag = `h${level}` as const;
    return (
      <Tag id={id} className={LEVEL_CLASSES[level]}>
        {children}
      </Tag>
    );
  };
}
