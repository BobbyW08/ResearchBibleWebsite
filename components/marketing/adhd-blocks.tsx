"use client";

import { BlocksRenderer } from "@strapi/blocks-react-renderer";
import { injectAdhComponents } from "@/lib/adhd-content";

type RendererProps = Parameters<typeof BlocksRenderer>[0];

// Renders the ADHD guide's Strapi Blocks body, with its interactive components
// in place of the "[COMPONENT: X]" marker paragraphs.
//
// This has to be a client component. <BlocksRenderer> is one, and React does
// not allow a server component to pass it functions, which is what its custom
// `blocks` renderers are. Pages pass only the body, which is plain JSON.
export default function AdhdBlocks({ body }: { body: unknown }) {
  const { data, injections } = injectAdhComponents(body);

  // "adhd-component-marker" is not one of the renderer's own node types, hence
  // the casts.
  const blocks = {
    "adhd-component-marker": ({ injectionIndex }: { injectionIndex?: number }) => {
      const injection = injectionIndex !== undefined ? injections[injectionIndex] : undefined;
      if (!injection) return null;
      const Component = injection.Component;
      return <Component />;
    },
  };

  return (
    <BlocksRenderer
      content={data as unknown as RendererProps["content"]}
      blocks={blocks as unknown as RendererProps["blocks"]}
    />
  );
}
