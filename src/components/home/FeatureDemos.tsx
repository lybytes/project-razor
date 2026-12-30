import { useState } from "react";
import { getLessonData, VERDICT_OPTIONS } from "@/data/courseData";
import { getConcept } from "@/data/concepts";
import { BrowserFrame } from "@/components/home/BrowserFrame";
import { DemoQuestion, type DemoStep } from "@/components/home/DemoQuestion";

/* ---- Learn: flip through the real Straw Man entry ---- */
const strawMan = getConcept("straw-man")!;
const learnTabs = [
  { label: "Name it", body: <><p className="rz-learn-quote">&ldquo;{strawMan.hook}&rdquo;</p><p>{strawMan.oneLiner}</p></> },
  { label: "Spot it", body: <ul>{strawMan.howToSpot.slice(0, 2).map(s => <li key={s}>{s}</li>)}</ul> },
  { label: "Answer it", body: <><p>{strawMan.refutation[0].text}</p><p className="rz-learn-quote">&ldquo;{strawMan.refutation[0].comeback}&rdquo;</p></> },
  { label: "But!", body: <p>{strawMan.exception?.split("\n\n")[0]}</p> },
];

export const LearnDemo = () => {
  const [tab, setTab] = useState(0);
  return (
    <BrowserFrame url="project-razor.com/train/lesson/1-2" label="Learn card: Straw Man">
      <div className="rz-app">
        <div className="rz-tabs">
          {learnTabs.map((t, i) => (
            <button key={t.label} type="button" aria-pressed={i === tab} onClick={() => setTab(i)}>{t.label}</button>
          ))}
        </div>
        <div className="rz-main rz-learn" aria-live="polite">
          <h4>{strawMan.name}</h4>
          {learnTabs[tab].body}
        </div>
      </div>
    </BrowserFrame>
  );
};

/* ---- Practice: judge it, then say what you'd check ---- */
const pension = getLessonData("2-1")!.drillQuestions.find(q => q.id === "d2-1-2")!;
const practiceSteps: DemoStep[] = [
  {
    prompt: "Does it hold up?",
    options: VERDICT_OPTIONS.map(v => v.label),
    correctIndex: VERDICT_OPTIONS.findIndex(v => v.value === pension.verdict),
    feedback: pension.verdictWhy ?? "",
  },
  { prompt: "So what would you actually check?", ...pension.whatToCheck! },
];

export const PracticeDemo = () => {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <BrowserFrame url="project-razor.com/train/lesson/2-1" label="Practice question from lesson 2.1">
      <div className="rz-app">
        <div className="rz-main">
          <p className="rz-scenario">&ldquo;{pension.scenario}&rdquo;</p>
          <DemoQuestion
            step={practiceSteps[step]}
            hint="Naming the move is step one. This is step two."
            picked={picked}
            onPick={setPicked}
            next={
              step === 0
                ? { label: "Continue", onClick: () => { setPicked(null); setStep(1); } }
                : { label: "See the course", to: "/train" }
            }
          />
        </div>
      </div>
    </BrowserFrame>
  );
};

/* ---- In the Wild: a post with its source and context ---- */
const phones = getLessonData("1-3")!.warzonePosts.find(p => p.id === "w1-3c")!;
const wildStep: DemoStep = {
  prompt: "What's the move here?",
  options: phones.options,
  correctIndex: phones.correctIndex,
  feedback: phones.explanation,
};

export const WildDemo = () => {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <BrowserFrame url="project-razor.com/train/lesson/1-3" label="In the Wild post from lesson 1.3">
      <div className="rz-app">
        <div className="rz-main">
          <p className="rz-context"><strong>Context.</strong> {phones.context}</p>
          <div className="rz-post">
            <p className="rz-by"><i aria-hidden="true">{phones.username[0]}</i>{phones.username}<span>{phones.platform}</span></p>
            <p className="rz-scenario">&ldquo;{phones.comment}&rdquo;</p>
          </div>
          <DemoQuestion
            step={wildStep}
            hint={phones.source}
            picked={picked}
            onPick={setPicked}
            next={{ label: "See the course", to: "/train" }}
          />
        </div>
      </div>
    </BrowserFrame>
  );
};
