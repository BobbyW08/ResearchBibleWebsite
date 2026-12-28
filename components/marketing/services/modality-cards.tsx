type Modality = {
  title: string;
  explanation: string;
};

// Same four modalities as before - copy is Bobby's own, kept as-is.
const MODALITIES: Modality[] = [
  {
    title: "Peer Support Principles",
    explanation:
      "Peer Support Specialist principles: lived experience paired with real training, so you're getting a peer who's walked through it, not just studied it.",
  },
  {
    title: "Trauma-Informed Parenting",
    explanation:
      "Understanding how trauma reshapes a child's nervous system, so we respond to what's actually driving the behavior instead of punishing the behavior itself.",
  },
  {
    title: "Brain-Based Parenting",
    explanation:
      "Working with how your child's brain develops and reacts under stress, not against it, so the strategies actually match what's happening in their head.",
  },
  {
    title: "DBT-Influenced Skill Building",
    explanation:
      "Practical, evidence-based skills for handling big emotions and hard moments in the room, borrowed from Dialectical Behavior Therapy and adapted for parents and kids.",
  },
];

// Static cards, per the redesign plan's Task 7 Step 2: the prior version
// required a hover/tap/focus "flip" to reveal each explanation (plus a
// separate mobile accordion variant). The wireframe's flip-card treatment
// is a static dark card with the title and explanation both visible at
// once, so both are rendered immediately here - no interaction, no
// mobile-specific fallback needed since there's nothing to expand.
function ModalityCard({ modality }: { modality: Modality }) {
  return (
    <div className="flex h-full flex-col gap-2 rounded-lg bg-[#2F2F2F] p-6 text-left">
      <span className="font-heading text-base font-bold tracking-tight text-brand-offwhite">
        {modality.title}
      </span>
      <span className="text-sm font-normal leading-relaxed text-brand-offwhite/70">
        {modality.explanation}
      </span>
    </div>
  );
}

export default function ModalityCards() {
  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {MODALITIES.map((modality) => (
        <ModalityCard key={modality.title} modality={modality} />
      ))}
    </div>
  );
}
