import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { InlineMarkdown } from "@/components/InlineMarkdown";

export interface DemoStep {
  prompt: string;
  options: string[];
  correctIndex: number;
  feedback: string;
}

interface DemoQuestionProps {
  step: DemoStep;
  /** e.g. "Step 1 of 2"; omit for single-question demos. */
  meta?: string;
  hint: ReactNode;
  picked: number | null;
  onPick: (index: number) => void;
  /** Either moves to the next step, or links into the real course on the last one. */
  next: { label: string } & ({ onClick: () => void } | { to: string });
}

/* A working copy of the course's question UI for the homepage. Answers on one
   tap (no submit) and records nothing: no progress, scores or analytics. */
export const DemoQuestion = ({ step, meta, hint, picked, onPick, next }: DemoQuestionProps) => {
  const promptRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const lastStep = useRef(step);
  const answered = picked !== null;

  // The button that was just pressed gets disabled or removed, so move focus on
  // to whatever comes next instead of dropping it to the top of the page.
  useEffect(() => {
    if (answered) feedbackRef.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
  }, [answered]);
  useEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    promptRef.current?.focus({ preventScroll: true });
  }, [step]);

  return (
    <div className="rz-question">
      <div className="rz-prompt">
        <h3 ref={promptRef} tabIndex={-1}>{step.prompt}</h3>
        {meta && <span>{meta}</span>}
      </div>
      <div className="rz-options" data-count={step.options.length}>
        {step.options.map((option, i) => {
          const isRight = answered && i === step.correctIndex;
          const isWrong = answered && i === picked && !isRight;
          return (
            <button
              key={option}
              type="button"
              className={`rz-option${isRight ? " is-right" : ""}${isWrong ? " is-wrong" : ""}`}
              disabled={answered}
              onClick={() => onPick(i)}
            >
              {option}
              <small>{isRight ? (picked === i ? "Correct" : "The answer") : isWrong ? "Your answer" : ""}</small>
            </button>
          );
        })}
      </div>
      <div className="rz-feedback" ref={feedbackRef} aria-live="polite">
        {answered ? (
          <>
            <p>
              <strong className={picked === step.correctIndex ? "is-right" : "is-wrong"}>{picked === step.correctIndex ? "Correct." : "Not quite."}</strong> <InlineMarkdown text={step.feedback} />
            </p>
            {"to" in next ? (
              <Link className="rz-btn" to={next.to}>{next.label}</Link>
            ) : (
              <button type="button" className="rz-btn" onClick={next.onClick}>{next.label}</button>
            )}
          </>
        ) : (
          <p>{hint}</p>
        )}
      </div>
    </div>
  );
};
