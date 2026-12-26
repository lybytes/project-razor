import { useState, type ReactNode } from "react";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import { StepQuestion } from "@/components/StepQuestion";
import { VERDICT_OPTIONS, type Judgement } from "@/data/courseData";

export type StepKind = "move" | "verdict" | "check";

interface CardStepsProps {
  card: Judgement & { options: string[]; correctIndex: number };
  /** Feedback shown after step 1 (Practice feedback or In the Wild explanation). */
  moveResult: ReactNode;
  /** Shown once every step on the card is answered, above Next (e.g. a counter line). */
  after?: ReactNode;
  nextLabel?: string;
  onResult: (step: StepKind, correct: boolean) => void;
  onNext: () => void;
}

/* Plays a card's steps one at a time in the same spot: name the move, then
   (if the card has a verdict) judge it, then (for "check"/"fair" with
   whatToCheck) say what to check. After each answer the learner taps Continue
   and the next step replaces the last; the scenario above stays put. A wrong
   answer never ends the card early. Remount per card (key). */
export const CardSteps = ({ card, moveResult, after, nextLabel = "Next", onResult, onNext }: CardStepsProps) => {
  const hasVerdict = !!card.verdict;
  const hasCheck = hasVerdict && card.verdict !== "dodge" && !!card.whatToCheck;
  const steps: StepKind[] = ["move", ...(hasVerdict ? ["verdict" as const] : []), ...(hasCheck ? ["check" as const] : [])];

  const [stepIndex, setStepIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;
  const meta = steps.length > 1 ? `Step ${stepIndex + 1} of ${steps.length}` : undefined;

  const handleAnswered = (correct: boolean) => {
    setAnswered(true);
    onResult(step, correct);
  };

  const goOn = () => {
    setStepIndex(i => i + 1);
    setAnswered(false);
  };

  return (
    <div className="cs-steps">
      {step === "move" && (
        <StepQuestion
          key="move"
          prompt="What's the move here?"
          meta={meta}
          options={card.options}
          correctIndex={card.correctIndex}
          result={moveResult}
          onAnswered={handleAnswered}
        />
      )}

      {step === "verdict" && (
        <StepQuestion
          key="verdict"
          prompt="Does it hold up?"
          meta={meta}
          options={VERDICT_OPTIONS.map(v => v.label)}
          correctIndex={VERDICT_OPTIONS.findIndex(v => v.value === card.verdict)}
          result={card.verdictWhy ? <p><InlineMarkdown text={card.verdictWhy} /></p> : null}
          onAnswered={handleAnswered}
          scrollOnMount
        />
      )}

      {step === "check" && card.whatToCheck && (
        <StepQuestion
          key="check"
          prompt="So what would you actually check?"
          meta={meta}
          options={card.whatToCheck.options}
          correctIndex={card.whatToCheck.correctIndex}
          result={<p><InlineMarkdown text={card.whatToCheck.feedback} /></p>}
          onAnswered={handleAnswered}
          scrollOnMount
        />
      )}

      {answered && isLast && after}
      {answered && (
        <div className="cs-foot is-single cs-in">
          <button type="button" className="rz-btn" onClick={isLast ? onNext : goOn}>{isLast ? nextLabel : "Continue"}</button>
        </div>
      )}
    </div>
  );
};
