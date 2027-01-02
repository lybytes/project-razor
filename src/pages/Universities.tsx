import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { modules, LESSON_MINUTES_ESTIMATE } from "@/data/courseData";
import { allConcepts } from "@/data/concepts";
import biases from "@/data/biases.json";

// DRAFT, first version. Lines marked "GUESS" are proposals for Billy to confirm,
// not established facts. Keep this page in step with the "Use by universities"
// section of the Terms in src/components/legal/LegalContent.tsx.

// Same contact address as the Privacy Policy and Terms.
const PILOT_EMAIL = "lybi@tcd.ie";

const ENQUIRY_HREF = `mailto:${PILOT_EMAIL}?subject=${encodeURIComponent("Razor pilot enquiry")}&body=${encodeURIComponent(
  [
    "Hi,",
    "",
    "I'd like to talk about trying Razor with my students.",
    "",
    "University and module:",
    "My role:",
    "Roughly how many students:",
    "When we'd like to start:",
    "Anything you'd need from us, or that we'd need from you:",
    "",
  ].join("\r\n"),
)}`;

const availableModules = modules.filter((m) => !m.locked);
const lessonCount = availableModules.reduce((n, m) => n + m.lessons.length, 0);
const libraryCount = allConcepts.length + biases.length; // allConcepts leaves out the biases
const plannedCount = modules.length - availableModules.length;

const copyEmail = async () => {
  try {
    await navigator.clipboard.writeText(PILOT_EMAIL);
    toast.success("Email address copied.");
  } catch {
    toast(`Our email address is ${PILOT_EMAIL}`, { duration: 15000 });
  }
};

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="pg-split">
    <h2>{title}</h2>
    <div className="pg-prose">{children}</div>
  </section>
);

const EnquiryActions = () => (
  <div className="pg-row">
    <a className="rz-btn rz-btn-solid" href={ENQUIRY_HREF}>Email us about a pilot</a>
    <button className="rz-btn" type="button" onClick={copyEmail}>Copy email address</button>
  </div>
);

const Universities = () => (
  <PageShell showStart={false}>
    <header className="pg-uni-intro">
      <h1>Try Razor with your students</h1>
      <p className="pg-lede">
        If you teach a module on critical thinking, argument or media literacy, you can run a small pilot of Razor
        alongside it. Here&apos;s what your students would do, and what Razor can&apos;t do yet.
      </p>
      <EnquiryActions />
    </header>

    <Section title="What students do">
      <p>
        Each lesson teaches two or three ways people argue badly. Students learn the tactic, practise on clear cases,
        then judge messier posts where context decides. Every module ends with a Gauntlet that mixes its tactics
        together.
      </p>
      <p>
        There are {availableModules.length} modules and {lessonCount} lessons to use today, plus a library of{" "}
        {libraryCount} fallacies, biases and tactics. We estimate about {LESSON_MINUTES_ESTIMATE} minutes a lesson, but
        we haven&apos;t timed it with real classes. Another {plannedCount} modules are planned and aren&apos;t ready.
      </p>
      <p>
        The quickest way to judge it is to <Link to="/train/lesson/1-1">try the first lesson yourself</Link>. You
        don&apos;t need an account.
      </p>
    </Section>

    {/* GUESS: the whole pilot shape below is a proposal. */}
    <Section title="How a pilot could run">
      <p>
        Start small. Students could do lesson 1 before a class, then finish the first module over the next week or two.
        You could spend part of a seminar on the cards they disagreed with. At the end, you and your students tell us
        what worked and what didn&apos;t.
      </p>
      <p>That&apos;s a starting point. We&apos;d agree the dates, group size and feedback with you first.</p>
    </Section>

    <Section title="What you need">
      <p>
        Students need a web browser and must be 16 or over. There&apos;s nothing to install, and you don&apos;t need to
        send us a class list.
      </p>
      <p>
        They don&apos;t need an account either. A free one lets them pick up their progress on another device. It takes
        an email address and a display name, which can be a nickname.
      </p>
      {/* GUESS: free pilots. Mirrors the Terms draft. */}
      <p>We won&apos;t charge you or your students for a pilot.</p>
    </Section>

    <Section title="What it can't do yet">
      <p>
        There&apos;s no lecturer dashboard, class group, marks export or university login. You won&apos;t see how a
        student did unless they choose to show you.
      </p>
      <p>
        Without an account, progress is only saved in the browser a student used. If they switch device or clear their
        browser, they&apos;ll start again.
      </p>
      {/* GUESS: no evaluation is recorded in the repo or project notes. */}
      <p>
        We also haven&apos;t measured whether Razor makes people better at critical thinking. Please don&apos;t use its
        scores for marks.
      </p>
    </Section>

    <Section title="Student data">
      <p>
        If a student makes an account, we hold their email address, display name, lesson progress, scores and XP. They
        can ask us to delete it at any time. Usage analytics are optional, and saying no doesn&apos;t limit what anyone
        can use.
      </p>
      {/* GUESS: a commitment, mirrored in the Terms draft. */}
      <p>
        We won&apos;t give a student&apos;s results to their university. We&apos;d ask you to keep the pilot optional,
        so nobody has to use Razor to pass your module.
      </p>
      <p>
        The full detail is in our <Link to="/privacy">Privacy Policy</Link> and <Link to="/terms">Terms</Link>. If your
        university needs a data protection or accessibility review first, tell us when you get in touch.
      </p>
    </Section>

    <section className="pg-close">
      <div>
        <h2>Get in touch</h2>
        <p>
          Tell us your university and module, roughly how many students you have in mind, and when you&apos;d like to
          start. The button opens a draft in your email app. If nothing opens, copy the address instead.
        </p>
      </div>
      <EnquiryActions />
    </section>
  </PageShell>
);

export default Universities;
