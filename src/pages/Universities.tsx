import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Copy, Mail } from "lucide-react";
import { toast } from "sonner";
import { Navigation } from "@/components/Navigation";
import { PageShell } from "@/components/PageShell";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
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

const linkClass = "text-primary underline underline-offset-4 hover:text-primary/80";

const copyEmail = async () => {
  try {
    await navigator.clipboard.writeText(PILOT_EMAIL);
    toast.success("Email address copied.");
  } catch {
    toast(`Our email address is ${PILOT_EMAIL}`, { duration: 15000 });
  }
};

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid gap-3 border-t border-border py-8 sm:grid-cols-[13rem_1fr] sm:gap-8">
    <h2 className="text-xl font-bold tracking-tight text-foreground">{title}</h2>
    <div className="max-w-[65ch] space-y-4 text-base leading-relaxed text-foreground/90">{children}</div>
  </section>
);

const EnquiryActions = () => (
  <div className="flex flex-col gap-3 sm:flex-row">
    <Button size="lg" asChild>
      <a href={ENQUIRY_HREF}>
        <Mail className="mr-2 h-4 w-4" /> Email us about a pilot
      </a>
    </Button>
    <Button size="lg" variant="outline" onClick={copyEmail}>
      <Copy className="mr-2 h-4 w-4" /> Copy email address
    </Button>
  </div>
);

const Universities = () => (
  <PageShell>
    <Navigation />
    <main className="container mx-auto flex-1 px-4 py-8 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <header className="mb-12">
          <p className="mb-3 text-sm font-medium text-muted-foreground">For universities</p>
          <h1 className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Try Razor with your students
          </h1>
          <p className="mb-8 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            If you teach a module on critical thinking, argument or media literacy, you can run a small pilot of Razor
            alongside it. Here&apos;s what your students would do, and what Razor can&apos;t do yet.
          </p>
          <EnquiryActions />
        </header>

        <Section title="What students do">
          <p>
            Each lesson teaches two or three ways people argue badly. Students learn the tactic, practise on clear
            cases, then judge messier posts where context decides. Every module ends with a Gauntlet that mixes
            its tactics together.
          </p>
          <p>
            There are {availableModules.length} modules and {lessonCount} lessons to use today, plus a library of{" "}
            {libraryCount} fallacies, biases and tactics. We estimate about {LESSON_MINUTES_ESTIMATE} minutes a lesson, but
            we haven&apos;t timed it with real classes. Another {plannedCount} modules are planned and aren&apos;t
            ready.
          </p>
          <p>
            The quickest way to judge it is to{" "}
            <Link to="/train/lesson/1-1" className={linkClass}>
              try the first lesson yourself
            </Link>
            . You don&apos;t need an account.
          </p>
        </Section>

        {/* GUESS: the whole pilot shape below is a proposal. */}
        <Section title="How a pilot could run">
          <p>
            Start small. Students could do lesson 1 before a class, then finish the first module over the next week or
            two. You could spend part of a seminar on the cards they disagreed with. At the end, you and your students
            tell us what worked and what didn&apos;t.
          </p>
          <p>That&apos;s a starting point. We&apos;d agree the dates, group size and feedback with you first.</p>
        </Section>

        <Section title="What you need">
          <p>
            Students need a web browser and must be 16 or over. After the first lesson, each one creates their own
            account with an email address and a display name, which can be a nickname. There&apos;s nothing to install,
            and you don&apos;t need to send us a class list.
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
            Lessons are saved to a student&apos;s account, but Gauntlet results are only saved in the browser they used.
            If they sign out or switch device, they&apos;ll have to redo the Gauntlet to reopen the next module.
          </p>
          {/* GUESS: no evaluation is recorded in the repo or project notes. */}
          <p>
            We also haven&apos;t measured whether Razor makes people better at critical thinking. Please don&apos;t use
            its scores for marks.
          </p>
        </Section>

        <Section title="Student data">
          <p>
            We hold each student&apos;s email address, display name, lesson progress, scores and XP. Usage analytics are
            optional, and saying no doesn&apos;t limit what they can use. Students can ask us to delete their account
            at any time.
          </p>
          {/* GUESS: a commitment, mirrored in the Terms draft. */}
          <p>
            We won&apos;t give a student&apos;s results to their university. We&apos;d ask you to keep the pilot
            optional, so nobody has to open an account to pass your module.
          </p>
          <p>
            The full detail is in our{" "}
            <Link to="/privacy" className={linkClass}>
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link to="/terms" className={linkClass}>
              Terms
            </Link>
            . If your university needs a data protection or accessibility review first, tell us when you get in touch.
          </p>
        </Section>

        <Section title="Get in touch">
          <p>
            Tell us your university and module, roughly how many students you have in mind, and when you&apos;d like to
            start. The button opens a draft in your email app. If nothing opens, copy the address instead.
          </p>
          <EnquiryActions />
        </Section>
      </div>
    </main>
    <Footer />
  </PageShell>
);

export default Universities;
