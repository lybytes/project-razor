import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { SiteHeader } from "@/components/razor/SiteHeader";
import { HeroDemo } from "@/components/home/HeroDemo";
import { LearnDemo, PracticeDemo, WildDemo } from "@/components/home/FeatureDemos";
import { Exhibits } from "@/components/home/Exhibits";
import { HomeFooter } from "@/components/home/HomeFooter";
import { getGauntletQuestions, getLessonConcepts, getLessonData, modules, FIRST_LESSON_ID } from "@/data/courseData";
import fallacies from "@/data/fallacies.json";
import biases from "@/data/biases.json";
import badFaith from "@/data/bad-faith.json";
import "@/components/home/home.css";

// Counted from the data, so the page never claims more than is there.
const libraryCount = fallacies.length + biases.length + badFaith.length;
const lessons = modules.flatMap(m => m.lessons);
const argumentCount =
  lessons.reduce((n, l) => n + l.drillQuestions.length + l.warzonePosts.length, 0) +
  modules.reduce((n, m) => n + getGauntletQuestions(m.id).length, 0);
const firstLessonConcepts = getLessonConcepts(getLessonData(FIRST_LESSON_ID)!).map(c => c.name);

const features = [
  {
    title: "Learn the move",
    body: "Each tactic gets a plain name, an example you’ll recognise, and something to say back. And if there are times it’s actually fair, you’ll see those too.",
    link: { to: "/learn/logical-fallacies/straw-man", label: "Read the Straw Man entry" },
    demo: <LearnDemo />,
  },
  {
    title: "Practise the call",
    body: "Spotting a tactic is the easy half. You also have to decide whether the point stands, and what you’d check before you believed it.",
    link: { to: "/train", label: "See all the lessons" },
    demo: <PracticeDemo />,
  },
  {
    title: "Meet it in the wild",
    body: "Posts and comments, with the messy context left in. Read what they’re replying to first, because that’s often what decides it.",
    link: { to: "/train/lesson/1-1", label: "Try three in lesson 1" },
    demo: <WildDemo />,
  },
];

const questions = [
  { q: "Do I need an account?", a: "No. You can do the whole course without one, and your progress is saved in your browser. A free account lets you pick it up on another device." },
  { q: "Does it cost anything?", a: "No. There’s nothing to pay for, and we don’t collect payment details." },
  { q: "Whose side is it on?", a: "Nobody’s. You’ll see bad arguments from across the political spectrum, because no side has a monopoly on them." },
  { q: "If I spot a fallacy, are they wrong?", a: "Not necessarily. A true claim can be badly argued. That’s why Razor asks whether the point holds up, not just what the move is called." },
  { q: "Are the examples real?", a: "In the Wild and Gauntlet posts each name their source. Where we made the situation up, the card says “Illustrative scenario”." },
  { q: "Will my progress carry over if I sign up later?", a: "Yes, if you sign up and confirm your email in the same browser. It won’t follow you to a different one." },
];

const Index = () => {
  const { hash } = useLocation();
  // Arriving from another page's "Questions" link: the router doesn't scroll to hashes.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, [hash]);

  return (
  <div className="rz home">
    <div className="rz-announce">
      <b>Module 2</b>
      <span>Playing on Feelings<i>: when mockery and the crowd stand in for an argument</i></span>
      <Link to="/train">See the course&nbsp;→</Link>
    </div>

    <div className="rz-top">
      <div className="rz-glow" aria-hidden="true" />
      <SiteHeader />
      <main>
        <section className="rz-intro">
          <h1><span>You&rsquo;re easier to fool </span><span>than you think.</span></h1>
          <p className="rz-sub">Razor trains you to spot a bad argument, and to notice when the cheap shot is actually a fair point.</p>
          <div className="rz-cta">
            <Link className="rz-btn" to="/train/lesson/1-1">Start Course</Link>
            <Link className="rz-btn rz-btn-quiet" to="/learn">Browse the Library</Link>
            <p>No sign-up required.</p>
          </div>
        </section>

        <HeroDemo />

        <div className="rz-proof">
          <p>Independent. Not funded by any party, campaign or advocacy organisation.</p>
          <dl>
            <div><dt>tactics and biases</dt><dd>{libraryCount}</dd></div>
            <div><dt>lessons</dt><dd>{lessons.length}</dd></div>
            <div><dt>arguments to judge</dt><dd>{argumentCount}</dd></div>
          </dl>
        </div>

        <section className="rz-band" aria-labelledby="how">
          <div className="rz-head rz-head-centre">
            <h2 id="how">Name it. Then judge it.</h2>
            <p>Shouting &ldquo;straw man!&rdquo; doesn&rsquo;t win anything. Every lesson takes you from the name of a move to whether it matters.</p>
          </div>
          {features.map(f => (
            <div className="rz-feature" key={f.title}>
              <div className="rz-feature-text">
                <h3>{f.title}</h3>
                <p>{f.body}</p>
                <Link className="rz-textlink" to={f.link.to}>{f.link.label}</Link>
              </div>
              {f.demo}
            </div>
          ))}
        </section>

        <section className="rz-band" aria-labelledby="exhibits">
          <div className="rz-head">
            <h2 id="exhibits">Three people who&rsquo;d like a word</h2>
            <p>Illustrative posts from lesson 1. Make up your mind before you look.</p>
          </div>
          <Exhibits />
        </section>

        <section className="rz-band" aria-labelledby="start">
          <div className="rz-head">
            <h2 id="start">Pick your way in</h2>
          </div>
          <div className="rz-ways">
            <div className="rz-way">
              <h3>Lesson 1</h3>
              <p>Two tactics to start with: {firstLessonConcepts.join(" and ")}. No sign-up required.</p>
              <Link className="rz-btn" to="/train/lesson/1-1">Start Course</Link>
            </div>
            <div className="rz-way">
              <h3>The Library</h3>
              <p>All {libraryCount} tactics and biases, to read in any order.</p>
              <Link className="rz-btn" to="/learn">Browse the Library</Link>
            </div>
            <div className="rz-way">
              <h3>The Gauntlet</h3>
              <p>{getGauntletQuestions(1).length} posts mixing every tactic in Module 1. Opens when you&rsquo;ve finished its lessons.</p>
              <Link className="rz-btn" to="/train">See what&rsquo;s before it</Link>
            </div>
          </div>
        </section>

        <section className="rz-band" id="questions" aria-labelledby="questions-title">
          <div className="rz-head">
            <h2 id="questions-title">Fair questions</h2>
          </div>
          <dl className="rz-faq">
            {questions.map(({ q, a }) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}
          </dl>
        </section>
      </main>
      <HomeFooter />
    </div>
  </div>
  );
};

export default Index;
