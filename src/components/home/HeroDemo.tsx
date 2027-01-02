import { useState } from "react";
import { getLessonData, FIRST_LESSON_ID, VERDICT_OPTIONS, type DrillQuestion } from "@/data/courseData";
import { BrowserFrame } from "@/components/home/BrowserFrame";
import { DemoQuestion, type DemoStep } from "@/components/home/DemoQuestion";

/* Lesson 1.1's contrast pair: the same comeback lands on two different
   arguments, once as a dodge and once as a fair point. */
const lesson = getLessonData(FIRST_LESSON_ID)!;
const pair = ["d1-p1", "d1-p2"].map(id => lesson.drillQuestions.find(q => q.id === id)!);

const THE_MOVE = "You failed science at school.";
const DECIDING_DETAIL = "I've read the climate papers myself";

const stepsFor = (card: DrillQuestion): DemoStep[] => [
  { prompt: "What's the move here?", options: card.options, correctIndex: card.correctIndex, feedback: card.feedback },
  {
    prompt: "Does it hold up?",
    options: VERDICT_OPTIONS.map(v => v.label),
    correctIndex: VERDICT_OPTIONS.findIndex(v => v.value === card.verdict),
    feedback: card.verdictWhy ?? "",
  },
];
const steps = pair.map(stepsFor);

const Marked = ({ text, phrase, className }: { text: string; phrase: string; className: string }) => {
  const at = text.indexOf(phrase);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className={className}>{phrase}</span>
      {text.slice(at + phrase.length)}
    </>
  );
};

export const HeroDemo = () => {
  const [card, setCard] = useState(0);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const isLast = card === 1 && step === 1;

  const goOn = () => {
    setPicked(null);
    if (step === 0) setStep(1);
    else {
      setCard(1);
      setStep(0);
    }
  };

  const [first, second] = pair[card].dialogue ?? [];

  return (
    <BrowserFrame url="project-razor.com/train/lesson/1-1" label="Try a question from lesson 1.1" className="rz-frame-hero">
      <div className="rz-app rz-app-hero">
        <div className="rz-side">
          <p>Lesson 1.1</p>
          <h2 className="rz-side-title">{lesson.title}</h2>
          <ol>
            {["Learn", "Practice", "In the Wild", "Summary"].map(stage => (
              <li key={stage} aria-current={stage === "Practice" ? "step" : undefined}>{stage}</li>
            ))}
          </ol>
        </div>
        <div className="rz-main">
          <dl
            key={card}
            className={`rz-talk${answered || step === 1 ? " is-marked" : ""}${answered && step === 1 ? " is-judged" : ""}`}
          >
            <dt>{first.speaker}</dt>
            <dd>&ldquo;<Marked text={first.line} phrase={DECIDING_DETAIL} className="rz-detail" />&rdquo;</dd>
            <dt>{second.speaker}</dt>
            <dd>&ldquo;<Marked text={second.line} phrase={THE_MOVE} className="rz-move" />&rdquo;</dd>
          </dl>
          <DemoQuestion
            step={steps[card][step]}
            meta={`Step ${step + 1} of 2`}
            hint={card === 1 && step === 0 ? "Person B says the same thing. Person A doesn't." : "This one's live. Pick an answer."}
            picked={picked}
            onPick={setPicked}
            next={
              isLast
                ? { label: "Start lesson 1", to: "/train/lesson/1-1" }
                : { label: step === 0 ? "Continue" : "Same line, new argument", onClick: goOn }
            }
          />
        </div>
      </div>
    </BrowserFrame>
  );
};
