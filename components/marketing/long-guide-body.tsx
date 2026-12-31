"use client";

import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import { makeHeadingBlock } from "@/components/marketing/long-guide-blocks";
import type { TocHeading } from "@/lib/blocks-toc";

// Client wrapper around BlocksRenderer + makeHeadingBlock. The page
// (a Server Component) cannot pass the HeadingBlock function itself as a
// prop into BlocksRenderer ("use client") - functions aren't serializable
// across the server/client boundary and Next throws at render time. This
// component takes only serializable data (the raw blocks content and the
// precomputed headings array) and builds HeadingBlock on the client side,
// where it's actually consumed.
export default function LongGuideBody({
  content,
  headings,
}: {
  content: Parameters<typeof BlocksRenderer>[0]["content"];
  headings: TocHeading[];
}) {
  const HeadingBlock = makeHeadingBlock(headings);
  return <BlocksRenderer content={content} blocks={{ heading: HeadingBlock }} />;
}
