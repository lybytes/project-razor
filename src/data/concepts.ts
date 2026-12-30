import fallacies from "@/data/fallacies.json";
import badFaith from "@/data/bad-faith.json";

export interface DialogueLine {
  speaker: string;
  line: string;
}

export interface ConceptExample {
  /** Flat form of the example; used for search and wherever `dialogue` is absent. */
  text: string;
  /** Optional structured exchange, rendered one speaker per line. */
  dialogue?: DialogueLine[];
  explanation: string;
}

/** A short clip of the tactic in the wild, embedded from the original upload. */
export interface ConceptClip {
  youtubeId: string;
  /** Seconds from the start of the full video. */
  start: number;
  end: number;
  title: string;
  channel: string;
  /** What's being discussed, shown before the clip. */
  setup: string;
  /** Names the move, not the person, and is fair about what else gets said. */
  takeaway: string;
}

export interface ConceptRefutation {
  /** What to do, in one line. Don't add a second line explaining it. */
  text: string;
  /** Something you could actually say. */
  comeback: string;
}

export interface Concept {
  name: string;
  slug: string;
  category: "Logical Fallacy" | "Bad-Faith Tactic";
  aka: string[];
  /** Formal (usually Latin) name, shown as a small "also known as" line under the plain name. */
  formalName?: string;
  hook: string;
  oneLiner: string;
  deepDive: string;
  howToSpot: string[];
  examples: ConceptExample[];
  /** Optional; shown in the course after "How to spot it". */
  clip?: ConceptClip;
  validUses?: string[];
  /** When the move is actually fair, with an example. Paragraphs split on blank lines.
      Shown as a "But!" card at the end of the concept in the course. */
  exception?: string;
  refutation: ConceptRefutation[];
  avoidance?: string[];
}

export const allConcepts: Concept[] = [
  ...(fallacies as Concept[]),
  ...(badFaith as Concept[]),
];

const bySlug = new Map(allConcepts.map(c => [c.slug, c]));

export const getConcept = (slug: string): Concept | undefined => bySlug.get(slug);
