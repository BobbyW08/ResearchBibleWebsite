export type GuidePillar = "stabilize" | "connect" | "structure" | "adapt";

export const PILLAR_LABELS: Record<GuidePillar, string> = {
  stabilize: "Stabilize",
  connect: "Connect",
  structure: "Structure",
  adapt: "Adapt",
};

export const PILLAR_EMOJI: Record<GuidePillar, string> = {
  stabilize: "🔴",
  connect: "🟡",
  structure: "🟢",
  adapt: "🔵",
};

export const PILLAR_PILL_CLASSES: Record<GuidePillar, string> = {
  stabilize: "bg-red-100 text-red-700",
  connect: "bg-green-100 text-green-800",
  structure: "bg-amber-100 text-amber-800",
  adapt: "bg-blue-100 text-blue-800",
};
