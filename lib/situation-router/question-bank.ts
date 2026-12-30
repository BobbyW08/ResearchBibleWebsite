// Shared pool the model selects 3 questions from per submission. Every
// question probes the parent's own responses and patterns, not only the
// child's behavior (design doc). Tags let the classifier filter to relevant
// candidates (by pillar - stabilize/connect/structure/adapt - and/or theme)
// before picking 3, so most situations should have several to choose from.

export interface QuestionBankEntry {
  id: string;
  text: string;
  tags: string[];
}

export const QUESTION_BANK: QuestionBankEntry[] = [
  {
    id: "own-reaction",
    text: "When this happens, what's the first thing that comes up for you - frustration, fear, exhaustion, something else?",
    tags: ["stabilize", "parent-reaction"],
  },
  {
    id: "what-tried",
    text: "What have you already tried, and how did it go?",
    tags: ["structure", "parent-reaction"],
  },
  {
    id: "pattern-time",
    text: "Does this tend to happen at a particular time of day, or after something specific?",
    tags: ["structure", "routine", "triggers"],
  },
  {
    id: "past-response",
    text: "Looking back, is there a response of yours that tends to make things better, or worse?",
    tags: ["connect", "parent-reaction"],
  },
  {
    id: "support-network",
    text: "Who else is involved day to day - a co-parent, another caregiver, a teacher - and are you on the same page with them?",
    tags: ["connect", "co-parenting"],
  },
  {
    id: "own-energy",
    text: "How much of this feels like it's about your child, versus how worn down you are right now?",
    tags: ["stabilize", "burnout", "parent-reaction"],
  },
  {
    id: "expectations",
    text: "What were you hoping would be different by now?",
    tags: ["structure", "expectations"],
  },
  {
    id: "child-voice",
    text: "If your child could explain what's going on from their side, what do you think they'd say?",
    tags: ["connect", "perspective"],
  },
  {
    id: "safety-at-home",
    text: "Does this ever escalate to a point where you or your child feel physically unsafe?",
    tags: ["stabilize", "safety"],
  },
  {
    id: "routine-change",
    text: "Has anything in the household routine changed recently - a move, a new sibling, a schedule shift?",
    tags: ["structure", "transitions", "routine"],
  },
  {
    id: "own-history",
    text: "Does any of this remind you of how things were handled in your own childhood?",
    tags: ["connect", "family-dynamics"],
  },
  {
    id: "consistency",
    text: "Are the rules or consequences around this the same every time, or do they shift depending on the day?",
    tags: ["structure", "discipline"],
  },
  {
    id: "screen-role",
    text: "Is a screen or device part of this situation, and if so, how?",
    tags: ["adapt", "screens"],
  },
  {
    id: "social-context",
    text: "Does this happen more at home, at school, or around other kids?",
    tags: ["adapt", "social"],
  },
  {
    id: "sleep-basics",
    text: "How has sleep been for your child lately - and for you?",
    tags: ["stabilize", "health"],
  },
  {
    id: "money-stress",
    text: "Is there financial pressure around this that's adding to the stress?",
    tags: ["adapt", "finances"],
  },
  {
    id: "own-support",
    text: "Do you have someone in your own life you can talk this through with?",
    tags: ["connect", "parental-self-care"],
  },
  {
    id: "warning-signs",
    text: "Are there small signs beforehand that usually tell you this is coming?",
    tags: ["structure", "triggers"],
  },
  {
    id: "age-stage",
    text: "Does this feel different than it did a year ago, or has it been pretty consistent?",
    tags: ["structure", "development"],
  },
  {
    id: "goal",
    text: "If this got better, what would you actually see change - in your child, or in how the day feels for you?",
    tags: ["stabilize", "goals"],
  },
  {
    id: "public-places",
    text: "Does this show up differently in public than it does at home?",
    tags: ["adapt", "public"],
  },
  {
    id: "communication-style",
    text: "When you try to talk about this with your child, how does that conversation usually go?",
    tags: ["connect", "communication"],
  },
];

export const QUESTION_BANK_IDS: Set<string> = new Set(QUESTION_BANK.map((entry) => entry.id));
