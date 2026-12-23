import {
  DualPathwayDiagram,
  DelayAversionSlider,
  EvidenceTierToggle,
  MythbusterCards,
  PathwayComparison,
  GlossaryTooltip,
  StrategyExplorer,
  TemperamentTimeline,
} from "@/components/mdx/adhd";
import type { StrapiBlocksNode } from "@/lib/migration/lexical-to-strapi-blocks";
import { injectMarkers, type AdhdInjectedNode } from "@/lib/adhd-blocks-injector";

// Map marker names to the real ADHD interactive components.
// These replace [COMPONENT: ComponentName] blocks in the Strapi Blocks body.
export const ADHD_COMPONENTS: Record<string, React.ComponentType> = {
  DualPathwayDiagram: DualPathwayDiagram as React.ComponentType,
  DelayAversionSlider: DelayAversionSlider as React.ComponentType,
  EvidenceTierToggle: EvidenceTierToggle as React.ComponentType,
  MythbusterCards: MythbusterCards as React.ComponentType,
  PathwayComparison: PathwayComparison as React.ComponentType,
  GlossaryTooltip: GlossaryTooltip as React.ComponentType,
  StrategyExplorer: StrategyExplorer as React.ComponentType,
  TemperamentTimeline: TemperamentTimeline as React.ComponentType,
};

export type { AdhdInjectedNode } from "@/lib/adhd-blocks-injector";

// Inject interactive components in place of [COMPONENT: X] marker paragraphs
// in a Strapi Blocks body. Returns the same data structure with injected
// nodes converted to a recognizable custom block type ("adhd-component-marker")
// that the page's <BlocksRenderer> `blocks` override can handle.
// Shared between the live ADHD deep dive page and its print/PDF route so the
// marker-replacement logic exists in exactly one place.
//
// The actual marker-matching/traversal logic lives in the dependency-free
// lib/adhd-blocks-injector.ts (no React/JSX imports), so it can be exercised
// directly by Node's test runner; this function just wires that logic to the
// real ADHD_COMPONENTS lookup.
export function injectAdhComponents(
  blocks: unknown
): { data: AdhdInjectedNode[]; injections: { key: string; Component: React.ComponentType }[] } {
  return injectMarkers(blocks as StrapiBlocksNode[] | null | undefined, ADHD_COMPONENTS);
}
