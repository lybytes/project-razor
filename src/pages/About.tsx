import { PageShell } from "@/components/PageShell";
import { Link } from "react-router-dom";

const pillars = [
  {
    title: "What it does",
    description:
      "Razor teaches you to spot a bad argument, and to notice when something that sounds like a cheap shot is actually a fair point.",
  },
  {
    title: "How it works",
    description:
      "Each lesson starts by teaching you a few tactics. Then you practise on short examples, and on messier posts like the ones you’d see online. A module ends with a Gauntlet, which mixes everything up.",
  },
  {
    title: "What’s in the Library",
    description:
      "Every tactic has its own page, with examples and ways to respond. The Library covers more than the course does, and you can read it in any order.",
  },
  {
    title: "Who it’s for",
    description:
      "Anyone aged 16 or over who argues with people, or reads other people arguing. You don’t need to know any of the terms before you start.",
  },
];

const framework = [
  {
    label: "Fallacies",
    text: "Mistakes in the argument itself. The reason someone gives doesn’t support what they’re claiming.",
  },
  {
    label: "Biases",
    text: "Mistakes in how we think. Everyone has them, and you usually won’t notice your own.",
  },
  {
    label: "Bad-faith arguments",
    text: "Ways of winning or dodging an argument without dealing with the point. The person using one isn’t trying to work out what’s true.",
  },
];

const About = () => (
  <PageShell>
    <h1>Project Razor</h1>
    <p className="pg-lede">Practice at spotting bad arguments, using the kind you&apos;d actually run into.</p>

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
          In philosophy, a razor is a rule of thumb for ruling out weak explanations. The best known is <strong>Occam&apos;s razor</strong>: don&apos;t assume more than you need to.
        </p>
        <p>
          That&apos;s the idea here too. Each tactic you learn is a quick test you can put an argument through.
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
      <h2>Whose side it&apos;s on</h2>
      <div className="pg-prose">
        <p>
          Razor is here to make you better at spotting bad reasoning. It doesn&apos;t take political positions.
        </p>
        <p>
          You&apos;ll see arguments from every part of the political spectrum, because no side has a monopoly on bad ones. Governments use straw men, and so do their critics. If we only picked examples from one direction, we&apos;d be teaching you who to side with, not how to think.
        </p>
        <p>
          When Razor takes apart an argument for a policy, it isn&apos;t arguing against the policy. You can defend a good idea badly. Deciding a claim is false because someone argued for it badly is a mistake too, called the &ldquo;fallacy fallacy&rdquo;, and it&apos;s an easy one to make once you&apos;ve learned a few names.
        </p>
        <p>
          Razor is independent. It isn&apos;t funded by, affiliated with, or acting on behalf of any party, campaign or advocacy organisation, and no political group has any say in what gets taught or which examples are used. What you conclude is up to you.
        </p>
      </div>
    </section>

    <section className="pg-close">
      <div>
        <h2>Try the first lesson</h2>
        <p>You don&apos;t need an account to do the course. A free one lets you pick up your progress on another device.</p>
      </div>
      <Link className="rz-btn rz-btn-solid" to="/train/lesson/1-1">Start Course</Link>
    </section>
  </PageShell>
);

export default About;
