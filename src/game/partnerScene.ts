import type { Verdict } from "@/data/courseData";

/* Scene 1: the partner. Illustrative scenario, invented people.
   Each round is judge first, then reply. Naming the tactic out loud scores
   the point but costs the relationship, which is the lesson of the scene. */

export type Mood = "neutral" | "annoyed" | "hurt" | "soft";
export type ReplyKind = "point" | "named" | "hit" | "gave-in" | "excuse";
export type ClueId = "calendar" | "bill" | "phone";

export interface Reply {
  kind: ReplyKind;
  text: string;
  samSays: string;
  mood: Mood;
  why: string;
  /** Overrides REPLY_EFFECTS where the usual cost doesn't fit. */
  effect?: Effect;
}

export interface Effect {
  point: number;
  bond: number;
}

export interface Round {
  id: string;
  context: string;
  youSay?: string;
  samSays: string;
  mood: Mood;
  verdict: Verdict;
  verdictWhy: string;
  tactic: string;
  href: string;
  replies: Reply[];
}

export const START_METER = 50;
export const GOOD_METER = 65;

export const REPLY_EFFECTS: Record<ReplyKind, Effect> = {
  point: { point: 8, bond: 8 },
  named: { point: 6, bond: -10 },
  hit: { point: -8, bond: -12 },
  "gave-in": { point: -8, bond: 4 },
  excuse: { point: -8, bond: -6 },
};

export const REPLY_LABELS: Record<ReplyKind, string> = {
  point: "Back to the point",
  named: "Slapped a label on it",
  hit: "Hit back",
  "gave-in": "Gave in",
  excuse: "Made an excuse",
};

export const VERDICT_CHOICES: { value: Verdict; label: string; hint: string }[] = [
  { value: "dodge", label: "Dodge", hint: "It skips what you said" },
  { value: "check", label: "Check it", hint: "There may be something in it" },
  { value: "fair", label: "Fair", hint: "They've got a point" },
];

export const CLUES: Record<ClueId, { label: string; text: string }> = {
  calendar: {
    label: "Calendar",
    text: "Three date nights this month, all crossed out. You cancelled every one.",
  },
  bill: {
    label: "Bill",
    text: "The electric. It says FINAL REMINDER in red.",
  },
  phone: {
    label: "Phone",
    text: "No new messages. The last one about the bill is from Sam, two weeks ago: \"I'll sort the electric by Friday.\"",
  },
};

export const CLUE_IDS = Object.keys(CLUES) as ClueId[];

export const rounds: Round[] = [
  {
    id: "text",
    context: "Sam said seven. It's now nine, and you didn't get a message.",
    youSay: "Could you text me when you're running late?",
    samSays: "So I'm not allowed friends now?",
    mood: "annoyed",
    verdict: "dodge",
    verdictWhy: "You asked for a text. Sam's answering a ban on friends, which nobody suggested.",
    tactic: "Straw Man",
    href: "/learn/logical-fallacies/straw-man",
    replies: [
      {
        kind: "named",
        text: "That's a straw man. I never said that.",
        samSays: "I'm not in a debate. I'm in my own kitchen.",
        mood: "annoyed",
        why: "You're right, and it doesn't help. Now you're arguing about how Sam argues.",
      },
      {
        kind: "gave-in",
        text: "Forget it. It doesn't matter.",
        samSays: "Right. Fine.",
        mood: "neutral",
        why: "It did matter. You'll be waiting up again next week.",
      },
      {
        kind: "point",
        text: "See your friends. I just want a text.",
        samSays: "Okay. I should've messaged you.",
        mood: "soft",
        why: "You cleared up what you didn't say, then repeated what you did.",
      },
      {
        kind: "hit",
        text: "With friends like yours, maybe not.",
        samSays: "Wow. So it is about my friends.",
        mood: "hurt",
        why: "You just made Sam's version of you true.",
      },
    ],
  },
  {
    id: "bill",
    context: "The electric bill is on its final reminder. You did forget Sam's mum's birthday last month.",
    youSay: "The electric bill's overdue. We need to sort it.",
    samSays: "Well, you forgot my mum's birthday.",
    mood: "annoyed",
    verdict: "dodge",
    verdictWhy: "It's true, and it deserves an apology. It still says nothing about the bill.",
    tactic: "You Do It Too",
    href: "/learn/logical-fallacies/tu-quoque",
    replies: [
      {
        kind: "point",
        text: "I did, and I'm sorry. Can we sort the bill too?",
        samSays: "She was upset, you know. But yeah, the bill.",
        mood: "soft",
        why: "Owning your bit takes the sting out. Then the bill's the only thing left.",
      },
      {
        kind: "hit",
        text: "Your mum's never remembered mine.",
        samSays: "Don't bring her into this.",
        mood: "hurt",
        why: "That's the same move back. Now there are two side arguments and one unpaid bill.",
      },
      {
        kind: "named",
        text: "That's just \"you do it too\". Answer the question.",
        samSays: "So my mum doesn't count?",
        mood: "hurt",
        why: "You spotted the move and stepped over a real hurt to say so.",
      },
      {
        kind: "gave-in",
        text: "You're right, I'm awful. I'll pay it myself.",
        samSays: "I didn't say you were awful.",
        mood: "neutral",
        why: "One mistake doesn't make the whole bill yours.",
      },
    ],
  },
  {
    id: "never-said",
    context: "Two weeks ago, Sam texted you: \"I'll sort the electric by Friday.\" Sam's never denied saying something before.",
    youSay: "You said you'd pay it two Fridays ago.",
    samSays: "I never said that.",
    mood: "neutral",
    verdict: "check",
    verdictWhy: "The text says otherwise, but it's two weeks old and this is a first. Forgetting looks the same as denying until you show Sam the message.",
    tactic: "Looks like Gaslighting",
    href: "/learn/bad-faith-arguments/gaslighting",
    replies: [
      {
        kind: "hit",
        text: "You lie about everything.",
        samSays: "Everything? Really?",
        mood: "hurt",
        why: "One wrong memory isn't \"everything\". You've swapped a claim you can prove for one you can't.",
      },
      {
        kind: "named",
        text: "Stop gaslighting me.",
        samSays: "Gaslighting? I forgot a text!",
        mood: "hurt",
        why: "Gaslighting means trying to make you doubt your own memory. One forgotten text doesn't show that.",
        effect: { point: -8, bond: -12 },
      },
      {
        kind: "gave-in",
        text: "Maybe I imagined it.",
        samSays: "Maybe. It's been a long week.",
        mood: "neutral",
        why: "You didn't imagine it. The text's on your phone.",
      },
      {
        kind: "point",
        text: "Here's your text. Did you mean a different bill?",
        samSays: "Oh. No, that's this one. I completely forgot.",
        mood: "soft",
        why: "You showed the evidence and left room for an honest mistake.",
      },
    ],
  },
  {
    id: "never-help",
    context: "This week you washed up twice. Sam did the cooking, the bins and all the laundry.",
    samSays: "And you never help round here.",
    mood: "annoyed",
    verdict: "check",
    verdictWhy: "\"Never\" is wrong, because you washed up twice. But Sam did nearly everything else, so there's a real complaint under it.",
    tactic: "Hasty Generalization",
    href: "/learn/logical-fallacies/hasty-generalization",
    replies: [
      {
        kind: "named",
        text: "\"Never\" is a generalisation. I washed up twice.",
        samSays: "Twice. Do you want a medal?",
        mood: "annoyed",
        why: "You won the word \"never\" and missed the week Sam's had.",
      },
      {
        kind: "point",
        text: "What's been landing on you this week?",
        samSays: "Cooking. Bins. All the laundry. I'm tired.",
        mood: "soft",
        why: "You skipped the exaggeration and went for the complaint underneath.",
      },
      {
        kind: "gave-in",
        text: "Fine. I'll do everything from now on.",
        samSays: "I didn't ask for everything.",
        mood: "neutral",
        why: "It sounds generous, but you still don't know what Sam needs.",
        effect: { point: -8, bond: -2 },
      },
      {
        kind: "hit",
        text: "You'd only moan that I did it wrong.",
        samSays: "So you've decided not to try?",
        mood: "hurt",
        why: "You guessed at a future complaint to get out of this one.",
      },
    ],
  },
  {
    id: "party",
    context: "Sam wants to go back out to Jess's party. You've been up since five for work.",
    youSay: "I can't tonight. I'm shattered.",
    samSays: "If you loved me, you'd come.",
    mood: "hurt",
    verdict: "dodge",
    verdictWhy: "Sam's left you two options: come, or don't love them. You can love someone and need sleep.",
    tactic: "False Dilemma",
    href: "/learn/logical-fallacies/false-dichotomy",
    replies: [
      {
        kind: "gave-in",
        text: "Okay. I'll get my coat.",
        samSays: "You can barely stand. Leave it.",
        mood: "neutral",
        why: "You accepted that staying in means you don't love Sam. It'll work next time too.",
      },
      {
        kind: "hit",
        text: "If you loved me, you wouldn't ask.",
        samSays: "Great. So neither of us does.",
        mood: "hurt",
        why: "Same trap, pointed the other way.",
      },
      {
        kind: "point",
        text: "I love you and I'm knackered. Both are true.",
        samSays: "I know. I just miss doing things with you.",
        mood: "soft",
        why: "You put the missing option back, and Sam told you what this was really about.",
      },
      {
        kind: "named",
        text: "That's a false dilemma.",
        samSays: "It's a party, not an exam.",
        mood: "annoyed",
        why: "Correct, and cold. Sam asked if you love them and got a definition.",
      },
    ],
  },
  {
    id: "friday",
    context: "The calendar has three date nights crossed out this month. You cancelled all three.",
    youSay: "Let's do dinner on Friday instead. I'll be there.",
    samSays: "You've cancelled on me three times this month. I doubt you'll show.",
    mood: "hurt",
    verdict: "fair",
    verdictWhy: "It stings, but it's about whether you'll turn up, and your record this month is the evidence for that.",
    tactic: "Looks like Attacking the Person",
    href: "/learn/logical-fallacies/ad-hominem",
    replies: [
      {
        kind: "excuse",
        text: "This month's been mad. Friday's different.",
        samSays: "You said that last time.",
        mood: "hurt",
        why: "It may be true, but Sam's got three reasons to doubt it and you've added none to believe it.",
      },
      {
        kind: "named",
        text: "That's a personal attack.",
        samSays: "It's a calendar. Look at it.",
        mood: "annoyed",
        why: "It isn't one. Sam's talking about what you did, and it bears directly on Friday.",
        effect: { point: -8, bond: -12 },
      },
      {
        kind: "hit",
        text: "You were two hours late tonight.",
        samSays: "I was. This is about Friday.",
        mood: "annoyed",
        why: "That's \"you do it too\", and this time it's yours.",
      },
      {
        kind: "point",
        text: "You're right, I have. I'll book it now.",
        samSays: "Okay. Get the place with the dumplings.",
        mood: "soft",
        why: "When they've got a point, give it to them. Then do something about it.",
      },
    ],
  },
];

export interface Ending {
  title: string;
  text: string;
  mood: Mood;
}

export const getEnding = (point: number, bond: number): Ending => {
  const heard = point >= GOOD_METER;
  const close = bond >= GOOD_METER;
  if (heard && close)
    return { title: "Sorted, and still speaking", text: "You said what you needed to and Sam felt heard. The kettle's on.", mood: "soft" };
  if (heard)
    return { title: "You won. Enjoy the sofa.", text: "You made your point and lost the evening. Being right about the argument wasn't the same as fixing it.", mood: "annoyed" };
  if (close)
    return { title: "Peace, for now", text: "Nobody's shouting, but not much got settled. You'll be back here next week.", mood: "neutral" };
  return { title: "Sam's gone to bed", text: "Too much got left unsaid, or said badly. Try fewer comebacks and more questions.", mood: "hurt" };
};
