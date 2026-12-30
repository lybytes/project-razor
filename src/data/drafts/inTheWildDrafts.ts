// DRAFT In the Wild cards. Not imported by the app: nothing here is live.
// Each card is an original, invented scenario based on a pattern seen in the
// Informal Fallacies dataset (Sahai et al., ACL 2021). No Reddit comment is
// quoted, and no usernames or comment IDs are kept.

import type { WarzonePost } from "@/data/courseData";

export interface DraftCard extends WarzonePost {
  /** Reviewer notes, never shown to learners. */
  review: {
    /** Dataset category and the pattern the card is built on. */
    pattern: string;
    /** Strongest case for a wrong answer, and why it fails. */
    steelman: string;
  };
}

export const inTheWildDrafts: DraftCard[] = [
  {
    id: "draft-01",
    source: "Illustrative scenario: workplace post",
    context: "A software team posts that they've been on call every weekend for two months. They're asking their company to share the rota more evenly.",
    platform: "LinkedIn",
    username: "Operations manager",
    comment: "Paramedics are on their knees. Warehouse staff can't cover their rent. And you lot are upset about a rota? Get some perspective.",
    options: ["Slippery Slope", "Worse Problems Exist", "Bandwagon Fallacy", "No tactic, straight argument"],
    correctIndex: 1,
    explanation: "They point at people who have it harder and stop there. The rota never gets a mention beyond a sneer.",
    counter: "Paramedics do have it harder. Is this rota fair or not?",
    verdict: "dodge",
    verdictWhy: "Someone else having a worse job doesn't make this rota fair. Sharing out the weekends wouldn't take anything away from paramedics.",
    review: {
      pattern: "worse_problems: burnt-out office workers told that warehouse staff and paramedics have it worse.",
      steelman: "'Fair': perspective matters. It fails because fixing the rota costs those other workers nothing, which is the opposite of draft-02.",
    },
  },
  {
    id: "draft-02",
    source: "Illustrative scenario: parish council spending",
    context: "A parish council has £20,000 left to spend this year. A resident suggests new flower beds by the village sign. The playground has been fenced off as unsafe since March, and the repair quote is £18,000.",
    platform: "Facebook",
    username: "Village noticeboard",
    comment: "Who cares about flower beds? The playground's been shut since March. Sort that out first.",
    options: ["Worse Problems Exist", "Appeal to Tradition", "Slippery Slope", "No tactic, straight argument"],
    correctIndex: 0,
    explanation: "They wave the flower beds away by pointing at a bigger problem. This time, look at the budget.",
    counter: null,
    verdict: "fair",
    verdictWhy: "There's one pot of £20,000 and the repair takes £18,000 of it. When the money can only really go to one thing, asking which matters more is the whole question.",
    review: {
      pattern: "worse_problems: 'there are bigger issues', in a case where the two really do compete.",
      steelman: "'No tactic': it's just setting priorities. The comment never mentions the shared budget, so the move is still 'who cares, this is worse'. The context is what makes it fair. This is the closest step-1 call in the set.",
    },
  },
  {
    id: "draft-03",
    source: "Illustrative scenario: supermarket age checks",
    context: "A supermarket says it will stop selling high-caffeine energy drinks to under-16s. It says the rule is about caffeine and covers no other products.",
    platform: "Twitter/X",
    username: "@tillreceipts",
    comment: "It always starts with something nobody minds. Energy drinks today, then fizzy drinks, then crisps. Give it two years and you'll need a passport to buy a biscuit.",
    options: ["Hasty Generalization", "Bandwagon Fallacy", "No tactic, straight argument", "Slippery Slope"],
    correctIndex: 3,
    explanation: "Energy drinks turn into biscuits in three steps, and none of the steps is explained.",
    counter: "The rule's about caffeine. How does that get you to crisps?",
    verdict: "dodge",
    verdictWhy: "The reason given is caffeine, and that doesn't stretch to crisps or biscuits. They never say what's wrong with the rule that's actually been announced.",
    review: {
      pattern: "slippery_slope: 'it always starts with something most people agree with', then food, then everything.",
      steelman: "'Check': shops do extend rules. It fails because the stated reason, caffeine, rules out the next steps. Same shape and verdict as w1-3c.",
    },
  },
  {
    id: "draft-04",
    source: "Illustrative scenario: gaming forum",
    context: "Players of a £60 game ask the studio to remove paid loot boxes. The studio says loot box sales pay for the servers and for updates after launch.",
    platform: "Reddit",
    username: "u/patchnotes_pls",
    comment: "It's loot boxes or no game. Servers cost money and staff need paying. Pick one.",
    options: ["Appeal to Nature", "Bandwagon Fallacy", "False Dilemma", "No tactic, straight argument"],
    correctIndex: 2,
    explanation: "Two options, loot boxes or nothing. Paid expansions, a subscription or a higher price don't get a look in.",
    counter: "Servers do cost money. Why are loot boxes the only way to pay for them?",
    verdict: "check",
    verdictWhy: "'Pick one' is wrong, because games can make money in other ways. But the studio says this money keeps the servers on, so it's fair to ask what would replace it.",
    review: {
      pattern: "blackwhite: a complaint about in-game purchases answered as if the only alternative were no income at all.",
      steelman: "'Dodge': the choice is plainly false. The studio's funding claim in the context is what tips it to 'check'. 'Appeal to Consequences' is left out of the options because it would be defensible.",
    },
  },
  {
    id: "draft-05",
    source: "Illustrative scenario: food safety advice",
    context: "A food safety page reminds people to cook chicken all the way through, because undercooked chicken can give you food poisoning.",
    platform: "Instagram",
    username: "@sundayroastclub",
    comment: "I've eaten it pink loads of times and never been ill once. This is just scaremongering 🙄",
    options: ["Hasty Generalization", "No tactic, straight argument", "Appeal to Nature", "Slippery Slope"],
    correctIndex: 0,
    explanation: "One person's luck gets turned into a rule for everyone.",
    counter: "Glad you've been fine. How many people haven't been?",
    verdict: "dodge",
    verdictWhy: "The advice says it can make you ill, not that it will every time. One person getting away with it fits that perfectly well.",
    review: {
      pattern: "hasty_generalization: 'never happened to me', used against food safety advice.",
      steelman: "'Check': personal experience is evidence. It fails because the warning already allows for people who don't get ill, so the story doesn't test it. Compare draft-06, where it does.",
    },
  },
  {
    id: "draft-06",
    source: "Illustrative scenario: local bus app",
    context: "A council says its new live bus app is 'working well'. It hasn't published any figures on how accurate the app is.",
    platform: "Facebook",
    username: "Local commuters' group",
    comment: "Used it twice. Both times the bus it showed never turned up. The whole thing's useless.",
    options: ["Attacking the Person", "Slippery Slope", "Hasty Generalization", "No tactic, straight argument"],
    correctIndex: 2,
    explanation: "Two bad trips become 'the whole thing's useless'. That's a big claim from two goes.",
    counter: "Two no-shows is annoying. How often does it get it wrong for everyone else?",
    verdict: "check",
    verdictWhy: "Two trips can't prove the app is useless. But 'working well' came with no figures, so two misses out of two is a good reason to ask for them.",
    review: {
      pattern: "hasty_generalization: a sweeping verdict built on one or two personal experiences.",
      steelman: "'Dodge': the sample is tiny. It fails because the comment speaks directly to the council's claim, and the council has offered nothing better. 'Fair' fails on 'the whole thing's useless'.",
    },
  },
  {
    id: "draft-07",
    source: "Illustrative scenario: rent control column",
    context: "A well-known heart surgeon writes a newspaper column saying rent control always leads to fewer homes. A reader replies with figures from three cities and asks how they fit his argument.",
    platform: "Twitter/X",
    username: "@morningpapers",
    comment: "He's one of the best heart surgeons in the country. I'll take his word on this, thanks.",
    options: ["Bandwagon Fallacy", "Appeal to Authority", "Hasty Generalization", "No tactic, straight argument"],
    correctIndex: 1,
    explanation: "The answer to a question about housing figures is his job title.",
    counter: "He's clearly a great surgeon. What about the figures from the three cities?",
    verdict: "dodge",
    verdictWhy: "Being brilliant at heart surgery doesn't make him an expert on housing. The reader's figures are still sitting there unanswered.",
    review: {
      pattern: "authority: 'who would I trust, the professor or a random commenter?', moved to an expert outside their field.",
      steelman: "'Check': he may have researched it. Nothing on the card says so, and the comment leans only on surgery. Compare draft-08, where the field matches.",
    },
  },
  {
    id: "draft-08",
    source: "Illustrative scenario: DIY group",
    context: "Someone wants to knock through a kitchen wall. One reply says it's fine because the wall sounds hollow. The poster's sister, a structural engineer, has looked at the house plans and says the wall is load-bearing.",
    platform: "Reddit",
    username: "u/measure_twice",
    comment: "Your sister's a structural engineer. If she says it's holding the house up, it's holding the house up. End of.",
    options: ["No tactic, straight argument", "Hasty Generalization", "Bandwagon Fallacy", "Appeal to Authority"],
    correctIndex: 3,
    explanation: "They give no reason except her job. But look at what her job is.",
    counter: null,
    verdict: "fair",
    verdictWhy: "This is exactly what structural engineers are trained to judge, and she's looked at the plans. That beats a knock on the plaster.",
    review: {
      pattern: "authority: trusting a trade expert over commenters, in a case where the expertise fits.",
      steelman: "'No tactic': trusting a relevant expert is sensible. The comment gives only her title and shuts the question down, so the move is there and step 2 clears it. 'Check' is tempting because of 'end of', but she has already done the checking.",
    },
  },
  {
    id: "draft-09",
    source: "Illustrative scenario: neighbourhood rumour",
    context: "A post claims a local café shut because it failed a hygiene inspection. It gives no source. Around 200 people reply, most of them repeating the claim. The café's latest published hygiene rating is 5, the top score.",
    platform: "Facebook",
    username: "Neighbourhood group",
    comment: "200 comments all saying the same thing. That many people can't be wrong.",
    options: ["Appeal to Authority", "Appeal to Tradition", "No tactic, straight argument", "Bandwagon Fallacy"],
    correctIndex: 3,
    explanation: "They're counting replies instead of looking for proof.",
    counter: "Has anyone here actually seen the inspection report?",
    verdict: "dodge",
    verdictWhy: "All 200 people are going off one post with no source. Repeating a rumour doesn't add evidence, and the published rating points the other way.",
    review: {
      pattern: "population: 'when everybody thinks it, it's probably so.'",
      steelman: "'Check': many independent witnesses would count for something. The context rules that out, because they're repeating one post.",
    },
  },
  {
    id: "draft-10",
    source: "Illustrative scenario: village bonfire",
    context: "A council suggests replacing a village's yearly bonfire with a light show, after complaints about smoke from people living next to the field.",
    platform: "Facebook",
    username: "Village events page",
    comment: "There's been a bonfire on that field every November for sixty years. That's reason enough to keep it.",
    options: ["Appeal to Nature", "Appeal to Tradition", "Bandwagon Fallacy", "No tactic, straight argument"],
    correctIndex: 1,
    explanation: "Sixty years is the whole argument. The smoke doesn't come up.",
    counter: "It clearly means a lot to people. What do we do about the smoke?",
    verdict: "check",
    verdictWhy: "Sixty years doesn't answer the smoke complaints. But this is a village celebration, so how much people value the tradition is part of the decision. It's worth asking them, and asking how bad the smoke gets.",
    review: {
      pattern: "tradition: 'we've always had an open fire at Christmas', used against a pollution rule.",
      steelman: "'Dodge': it ignores the smoke. The deciding detail is that the thing being changed is itself a tradition, so its history is relevant, just not 'reason enough'. The closest step-2 call in the set.",
    },
  },
];
