import fs from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "content", "data");

export interface DashboardTopic {
  id: string;
  slug: string;
  title: string;
  fullTitle: string;
  subtitle: string;
}

export interface DashboardStat {
  id: string;
  value: string;
  label: string;
  detail?: string;
  citationId?: string;
}

export interface ConsensusItem {
  treatment: string;
  evidenceLevel: string;
  effectSize: string;
  note?: string;
  citationId?: string;
}

export interface DisagreementRow {
  topic: string;
  strongClaim: string;
  softerClaim: string;
  citationId?: string;
  flaggedForReview?: boolean;
}

export interface LookalikeItem {
  label: string;
  howItLooksSimilar: string;
  keyDifference: string;
  citationId?: string;
}

export interface DecisionTreeBranch {
  label: string;
  /** Shown as the outcome if this branch has no `next` node. */
  result?: string;
  /** Id of the next node to show, if this branch continues the tree. */
  next?: string;
}

export interface DecisionTreeNode {
  id: string;
  question: string;
  branches: DecisionTreeBranch[];
}

export interface DashboardData {
  topic: DashboardTopic;
  heroStat: DashboardStat;
  quickStats: DashboardStat[];
  consensusMeter: {
    title: string;
    description: string;
    items: ConsensusItem[];
  };
  whereExpertsDisagree: {
    title: string;
    description: string;
    rows: DisagreementRow[];
  };
  /** "What looks like this but isn't" comparison — optional, renders only when present. */
  lookalikesComparison?: {
    title: string;
    description: string;
    items: LookalikeItem[];
  };
  /** "When to get more help" branching guide — optional, renders only when present. */
  decisionTree?: {
    title: string;
    description: string;
    startNodeId: string;
    nodes: DecisionTreeNode[];
  };
}

export async function getDashboardSlugs(): Promise<string[]> {
  const files = await fs.readdir(DATA_DIR);
  return files
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.replace(/\.json$/, ""));
}

export async function getDashboardData(
  slug: string,
): Promise<DashboardData | null> {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, `${slug}.json`), "utf-8");
    return JSON.parse(raw) as DashboardData;
  } catch {
    return null;
  }
}
