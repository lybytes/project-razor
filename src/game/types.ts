import type { Verdict } from "@/data/courseData";

/* A scene is one argument with one person, in one room. Each round is judge
   first, then reply. Everything specific to a scene lives in scenes/; the
   engine is RoomCanvas and PlayScene. */

/** What the other person's face is doing. Each scene words these its own way. */
export type Mood = "neutral" | "annoyed" | "hurt" | "soft";
export type ReplyKind = "point" | "named" | "hit" | "gave-in" | "excuse";

export interface Effect {
  point: number;
  bond: number;
}

export interface Reply {
  kind: ReplyKind;
  text: string;
  theySay: string;
  mood: Mood;
  why: string;
  /** Overrides the scene's usual effect or label where they don't fit. */
  effect?: Effect;
  label?: string;
}

export interface Round {
  id: string;
  context: string;
  youSay?: string;
  theySay: string;
  mood: Mood;
  verdict: Verdict;
  verdictWhy: string;
  tactic: string;
  href: string;
  replies: Reply[];
}

export interface Ending {
  title: string;
  text: string;
  mood: Mood;
}

export type Point = { x: number; y: number };

/** hit: x, y, w, h of the thing. marker: where the "!" floats. stand: where you go to use it. */
export interface Target {
  hit: [number, number, number, number];
  marker: [number, number];
  stand: Point;
}

export interface Clue extends Target {
  id: string;
  label: string;
  text: string;
}

export interface SceneDef {
  id: string;
  title: string;
  /** One line for the scene list. */
  blurb: string;
  them: string;
  /** The second meter: who you can lose while winning the argument. */
  bondLabel: string;
  copy: {
    intro: string;
    /** Button once every clue is seen, and the one that skips them. */
    ready: string;
    skip: string;
    arriving: string;
    arrived: string;
    talk: string;
    review: string;
    roomAlt: string;
    talkAlt: string;
  };
  moods: Record<Mood, string>;
  effects: Record<ReplyKind, Effect>;
  clues: Clue[];
  rounds: Round[];
  endings: Record<"both" | "pointOnly" | "bondOnly" | "neither", Ending>;
  stage: {
    start: Point;
    /** Where you and they stand to argue. Keep the middle of the two at x = 85. */
    you: Point;
    them: Point;
    /** x, y, w, h you can't walk into. */
    blocked: [number, number, number, number][];
  };
  art: {
    room: string;
    you: string;
    them: string;
    portraits: Record<Mood, string>;
    /** Furniture people can walk behind. x, y is the middle of its base. */
    props?: { src: string; x: number; y: number; w: number; h: number; mirror?: boolean }[];
  };
}

export const START_METER = 50;
export const GOOD_METER = 65;

export const REPLY_LABELS: Record<ReplyKind, string> = {
  point: "Back to the point",
  named: "Slapped a label on it",
  hit: "Hit back",
  "gave-in": "Gave in",
  excuse: "Made an excuse",
};

export const VERDICT_CHOICES: { value: Verdict; label: string; hint: string }[] = [
  { value: "dodge", label: "Dodge", hint: "It skips the point" },
  { value: "check", label: "Check it", hint: "There may be something in it" },
  { value: "fair", label: "Fair", hint: "They've got a point" },
];

export const getEnding = (scene: SceneDef, { point, bond }: Effect): Ending => {
  const heard = point >= GOOD_METER;
  const close = bond >= GOOD_METER;
  return scene.endings[heard ? (close ? "both" : "pointOnly") : close ? "bondOnly" : "neither"];
};
