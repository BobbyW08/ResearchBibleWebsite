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

// Map marker names to the real ADHD interactive components.
// These replace [COMPONENT: ComponentName] blocks in the Payload body.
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

// Inject interactive components in place of [COMPONENT: X] marker paragraphs
// in a Lexical body. Returns the same data structure with injected nodes converted
// to a recognizable custom type that the custom RichText renderer can handle.
// Until the migration script runs and stores [COMPONENT: X] markers in Payload,
// this page falls back to rendering the body as-is (all text, no markers).
// Shared between the live ADHD deep dive page and its print/PDF route so the
// marker-replacement logic exists in exactly one place.
export function injectAdhComponents(
  lexical: unknown
): { data: unknown; injections: { key: string; Component: React.ComponentType }[] } {
  const injections: { key: string; Component: React.ComponentType }[] = [];
  if (!lexical) return { data: lexical, injections };

  const root = (lexical as { root?: { children?: unknown[] } })?.root;
  if (!root?.children) return { data: lexical, injections };

  const MARKER_RE = /^\[COMPONENT:\s*(\w+)\]$/;

  const newChildren = (root.children as unknown[]).map((node, i) => {
    const n = node as { type?: string; children?: { text?: string }[] };
    if (n.type !== "paragraph") return node;
    const text = (n.children ?? []).map((c) => c.text ?? "").join("").trim();
    const match = MARKER_RE.exec(text);
    if (!match) return node;
    const componentName = match[1];
    const Component = ADHD_COMPONENTS[componentName];
    if (!Component) return node;
    const key = `adhd-inject-${i}`;
    injections.push({ key, Component });
    // Replace the paragraph with a custom marker node that carries the injection key.
    return { type: "adhd-component-marker", markerKey: key, injectionIndex: injections.length - 1 };
  });

  return {
    data: { ...lexical, root: { ...root, children: newChildren } },
    injections,
  };
}
