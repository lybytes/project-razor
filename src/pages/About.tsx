import { PageShell } from "@/components/PageShell";
import { Link } from "react-router-dom";

const pillars = [
  {
    title: "Our Mission",
    description:
      "To empower individuals with the tools and knowledge needed to identify and counter logical fallacies and bad-faith arguments in everyday discourse.",
  },
  {
    title: "Our Approach",
    description:
      "Combining education with interactive training, we help users develop practical skills through realistic scenarios and real-world examples.",
  },
  {
    title: "What We Teach",
    description:
      "Logical fallacies, cognitive biases, and bad-faith argumentation tactics through comprehensive libraries and interactive training modes.",
  },
  {
    title: "Who It's For",
    description:
      "Students, educators, debaters, journalists, and anyone who wants to think more critically and communicate more effectively.",
  },
];

const framework = [
  {
    label: "Biases",
    text: "Systematic patterns of deviation from rationality in judgment. These are unconscious mental shortcuts that can lead us astray.",
  },
  {
    label: "Fallacies",
    text: "Errors in reasoning that undermine the logic of an argument. These are flaws in the structure of arguments themselves.",
  },
  {
    label: "Bad-Faith Arguments",
    text: "Manipulative tactics used to win arguments dishonestly. These are deliberate strategies to avoid genuine discussion.",
  },
];

const About = () => (
  <PageShell>
    <h1>Project Razor</h1>
    <p className="pg-lede">
      A training platform for how to think clearly, when someone is trying to make you think badly.
    </p>

    <div className="pg-pillars">
      {pillars.map(pillar => (
        <section key={pillar.title}>
          <h2>{pillar.title}</h2>
          <p>{pillar.description}</p>
        </section>
      ))}
    </div>

    <section className="pg-split">
      <h2>Why &ldquo;Razor&rdquo;?</h2>
      <div className="pg-prose">
        <p>
          The name is inspired by <strong>Occam&apos;s Razor</strong> — the principle that simpler explanations are generally better than complex ones. In critical thinking, a &ldquo;razor&rdquo; is a tool that cuts through noise to reveal truth.
        </p>
        <p>
          Project Razor gives you multiple &ldquo;razors&rdquo;, sharp mental tools to cut through faulty logic, identify cognitive traps, and recognize manipulative tactics.
        </p>
      </div>
    </section>

    <section className="pg-split">
      <h2>What Razor covers</h2>
      <dl className="pg-terms">
        {framework.map(item => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.text}</dd>
          </div>
        ))}
      </dl>
    </section>

    <section className="pg-split">
      <h2>What this is for</h2>
      <div className="pg-prose">
        <p>
          Razor exists to make you better at spotting bad reasoning. That&apos;s the whole purpose, and it&apos;s the reason the platform doesn&apos;t take political positions.
        </p>
        <p>
          You&apos;ll encounter arguments here from every part of the political spectrum, because bad reasoning isn&apos;t concentrated on one side of it. Strawmen, false dilemmas and appeals to emotion get used by governments and by their critics, by campaigners and by the people who oppose them. An educational platform that drew its examples from only one direction wouldn&apos;t be teaching critical thinking, but allegiance.
        </p>
        <p>
          Therefore the goal in every exercise is the reasoning, not the conclusion. When Razor takes apart a fallacious argument for a claim, idea or policy, that is not an argument against the policy. A position can be badly defended and still be correct. Treating a bad argument as proof that the whole claim is false is itself a fallacy (the &ldquo;Fallacy Fallacy&rdquo;), and it&apos;s one of the most common mistakes made by people who have just learned to name a few others.
        </p>
        <p>
          Razor is independent. It isn&apos;t funded by, affiliated with, or acting on behalf of any party, campaign or advocacy organisation, and no political group has input into what gets taught or which examples are used. We sincerely hope users can use the tools we teach them to formulate their own opinions.
        </p>
      </div>
    </section>

    <section className="pg-close">
      <div>
        <h2>Start training your judgment</h2>
        <p>You don&apos;t need an account to do the course. A free one lets you pick up your progress on another device.</p>
      </div>
      <Link className="rz-btn rz-btn-solid" to="/train/lesson/1-1">Start Course</Link>
    </section>
  </PageShell>
);

export default About;
