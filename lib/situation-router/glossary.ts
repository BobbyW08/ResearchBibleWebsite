// Human-reviewable "why" glossary. The model only ever selects one entry and
// lightly rewords its whyText - it never writes this content itself. Every
// whyText is hedged ("it could be", "it sounds like"), never diagnostic.
//
// Pending human review before launch: Bobby reviews every whyText here
// before any of it reaches a parent (design doc). The draft below was
// checked against this session's research-bible safety-section digest where
// one was available at authoring time - see the Task 2 ledger for which
// topics that covered.

export interface GlossaryEntry {
  id: string;
  whyText: string;
  destinationType: "pain-point" | "guide";
  destinationSlug: string;
}

export const GLOSSARY: GlossaryEntry[] = [
  // Safe-default fallback (Task 3): classifyInitial/classifyFollowup return
  // this id when the model call fails or its output fails validation.
  // connection-principles is the broadest-applicable Long Guide topic, so
  // it's a safe generic destination even with no real topic match.
  {
    id: "general-fallback",
    whyText:
      "It sounds like you're dealing with something that doesn't fit neatly into one category - that's okay. Strengthening the basics of connection with your child is almost always a good place to start.",
    destinationType: "guide",
    destinationSlug: "connection-principles",
  },
  // Pain Points (10) - destinationSlug is the Pain Point's own slug.
  {
    id: "meltdowns",
    whyText:
      "It could be that your child doesn't yet have the words or the nervous-system control to handle big feelings any other way - meltdowns are often more about being overwhelmed than about defiance.",
    destinationType: "pain-point",
    destinationSlug: "meltdowns",
  },
  {
    id: "screens",
    whyText:
      "It sounds like screens might have become the easiest way to manage a hard moment, for your child or for the household - that's common and usually fixable without a dramatic ban. It's still worth keeping an eye on how it shows up, since screen struggles can range from everyday overuse to online-safety concerns.",
    destinationType: "pain-point",
    destinationSlug: "screens",
  },
  {
    id: "wontlisten",
    whyText:
      "It could be that \"not listening\" is really a mismatch between what's being asked and what your child can actually do right now, not a choice to ignore you.",
    destinationType: "pain-point",
    destinationSlug: "wontlisten",
  },
  {
    id: "anxiety",
    whyText:
      "It sounds like anxiety might be driving this more than the situation itself - anxiety can look like defiance or illness before it looks like fear. Most of the time this responds well to support at home, though it's worth watching closely if your child's mood, sleep, or sense of hope seems to be slipping.",
    destinationType: "pain-point",
    destinationSlug: "anxiety",
  },
  {
    id: "bedtime",
    whyText:
      "It could be that bedtime has turned into a power struggle layered on top of a real sleep or body-regulation issue - both tend to need attention.",
    destinationType: "pain-point",
    destinationSlug: "bedtime",
  },
  {
    id: "homework",
    whyText:
      "It sounds like homework time might be triggering a stress response that makes it harder to focus, not pure avoidance.",
    destinationType: "pain-point",
    destinationSlug: "homework",
  },
  {
    id: "aggression",
    whyText:
      "It could be that hitting, biting, or throwing is your child's fastest release valve right now, especially if their words haven't caught up to their feelings yet. If it's causing injury, involves a weapon, or anyone in the house feels unsafe, that's worth treating as more urgent than a typical phase.",
    destinationType: "pain-point",
    destinationSlug: "aggression",
  },
  {
    id: "routines",
    whyText:
      "It sounds like mornings might be chaotic because the routine itself needs rebuilding, not because of willful resistance.",
    destinationType: "pain-point",
    destinationSlug: "routines",
  },
  {
    id: "teen",
    whyText:
      "It could be that your teen pulling away is a normal, if painful, part of building their own identity - not a rejection of you.",
    destinationType: "pain-point",
    destinationSlug: "teen",
  },
  {
    id: "burnout",
    whyText:
      "It sounds like you might be running on empty - burnout is common for parents carrying this kind of load, and it's worth taking seriously.",
    destinationType: "pain-point",
    destinationSlug: "burnout",
  },
  // Long Guide topics (20) - destinationSlug is the Long Guide's own slug;
  // resolveGuideDestination looks up the paired Short Guide separately.
  {
    id: "co-parenting",
    whyText:
      "It could be that inconsistency between households or caregivers is making this harder to resolve than it needs to be.",
    destinationType: "guide",
    destinationSlug: "co-parenting",
  },
  {
    id: "communication",
    whyText:
      "It sounds like how conversations are happening, not just what's being said, might be part of what's getting stuck.",
    destinationType: "guide",
    destinationSlug: "communication",
  },
  {
    id: "connection-principles",
    whyText: "It could be that the relationship itself needs a little rebuilding before any strategy will land.",
    destinationType: "guide",
    destinationSlug: "connection-principles",
  },
  {
    id: "contribution-and-chores",
    whyText:
      "It sounds like chores might be a bigger flashpoint than the chore itself - often it's really about fairness or independence.",
    destinationType: "guide",
    destinationSlug: "contribution-and-chores",
  },
  {
    id: "de-escalation",
    whyText:
      "It could be that what's needed in the moment is less about discipline and more about helping everyone's nervous system settle first.",
    destinationType: "guide",
    destinationSlug: "de-escalation",
  },
  {
    id: "family-dynamics",
    whyText: "It sounds like this might be tangled up with bigger patterns in how the family operates, not just this one moment.",
    destinationType: "guide",
    destinationSlug: "family-dynamics",
  },
  {
    id: "friendship-social-coaching",
    whyText:
      "It could be that your child is still building the social skills this situation calls for, and could use some coaching rather than correction.",
    destinationType: "guide",
    destinationSlug: "friendship-social-coaching",
  },
  {
    id: "healthy-bodies-calm-homes",
    whyText: "It sounds like sleep, food, or movement basics might be playing a bigger role here than it looks like on the surface.",
    destinationType: "guide",
    destinationSlug: "healthy-bodies-calm-homes",
  },
  {
    id: "high-risk-kids",
    whyText:
      "It could be that this situation involves risk factors - like serious safety concerns, substance use, or a history of trauma - that go beyond everyday parenting strategies and deserve closer, more careful attention.",
    destinationType: "guide",
    destinationSlug: "high-risk-kids",
  },
  {
    id: "household-finance-money-skills",
    whyText: "It sounds like money stress or money habits might be part of what's driving this, even if it doesn't look that way at first.",
    destinationType: "guide",
    destinationSlug: "household-finance-money-skills",
  },
  {
    id: "mindsets",
    whyText:
      "It could be that how you're each interpreting what's happening is shaping it as much as the behavior itself.",
    destinationType: "guide",
    destinationSlug: "mindsets",
  },
  {
    id: "modern-digital-social-world",
    whyText:
      "It sounds like this might be tangled up with how kids socialize and self-regulate online now, which looks different than it did a generation ago - and can range from ordinary screen-time friction to online relationships that need a closer look.",
    destinationType: "guide",
    destinationSlug: "modern-digital-social-world",
  },
  {
    id: "motivation",
    whyText: "It could be that what looks like laziness or defiance is really a motivation gap - the goal doesn't feel reachable or worth it yet.",
    destinationType: "guide",
    destinationSlug: "motivation",
  },
  {
    id: "parental-mental-health-substance-abuse",
    whyText:
      "It sounds like your own mental health or substance use might be part of what's making this harder to handle right now - that's common, it's not a verdict on you as a parent, and it's worth addressing directly rather than carrying alone.",
    destinationType: "guide",
    destinationSlug: "parental-mental-health-substance-abuse",
  },
  {
    id: "parenting-styles",
    whyText: "It could be that the approach being used doesn't quite match what this particular child needs right now.",
    destinationType: "guide",
    destinationSlug: "parenting-styles",
  },
  {
    id: "principles-effective-discipline",
    whyText: "It sounds like the discipline approach in play might need adjusting - what worked before doesn't always keep working as kids grow.",
    destinationType: "guide",
    destinationSlug: "principles-effective-discipline",
  },
  {
    id: "public-places-without-panic",
    whyText: "It could be that public settings are harder because of sensory or social demands that don't show up the same way at home.",
    destinationType: "guide",
    destinationSlug: "public-places-without-panic",
  },
  {
    id: "raising-resilient-kind-kids",
    whyText: "It sounds like this might be a chance to build resilience and empathy skills directly, not just manage the moment.",
    destinationType: "guide",
    destinationSlug: "raising-resilient-kind-kids",
  },
  {
    id: "understanding-adhd",
    whyText: "It could be that ADHD-related differences in attention or impulse control are part of what's going on here.",
    destinationType: "guide",
    destinationSlug: "understanding-adhd",
  },
  {
    id: "values",
    whyText:
      "It sounds like this might come down to a values mismatch - what matters most to you versus what your child is prioritizing right now.",
    destinationType: "guide",
    destinationSlug: "values",
  },
];

export const GLOSSARY_IDS: Set<string> = new Set(GLOSSARY.map((entry) => entry.id));
