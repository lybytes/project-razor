import { useEffect, useId, useRef, useState, type ReactNode } from "react";

interface StepQuestionProps {
  prompt: string;
  /** e.g. "Step 1 of 2"; omitted on single-step cards. */
  meta?: string;
  options: string[];
  correctIndex: number;
  /** Shown under the Correct / Not quite header once answered. */
  result: ReactNode;
  onAnswered: (correct: boolean) => void;
  /** Bring this step into view when it replaces the previous one (steps 2 and 3). */
  scrollOnMount?: boolean;
}

/* One select-then-submit question with its feedback panel. A card is made of
   one to three of these stacked: name the move, judge it, what to check. */
export const StepQuestion = ({ prompt, meta, options, correctIndex, result, onAnswered, scrollOnMount = false }: StepQuestionProps) => {
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const promptId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scrollOnMount || !rootRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rootRef.current.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [scrollOnMount]);

  const isCorrect = submitted && selected === correctIndex;

  const submit = () => {
    if (selected === null || submitted) return;
    setSubmitted(true);
    onAnswered(selected === correctIndex);
  };

  return (
    <div ref={rootRef} className="cs-step cs-in">
      <div className="rz-prompt">
        <h3 id={promptId}>{prompt}</h3>
        {meta && <span>{meta}</span>}
      </div>

      <div className="rz-options" data-count={options.length} role="radiogroup" aria-labelledby={promptId}>
        {options.map((opt, i) => {
          const isRight = submitted && i === correctIndex;
          const isWrong = submitted && i === selected && !isRight;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={selected === i}
              disabled={submitted}
              onClick={() => !submitted && setSelected(i)}
              className={`rz-option${isRight ? " is-right" : ""}${isWrong ? " is-wrong" : ""}`}
            >
              {opt}
              <small>{isRight ? (selected === i ? "Correct" : "The answer") : isWrong ? "Your answer" : ""}</small>
            </button>
          );
        })}
      </div>

      {submitted ? (
        <div className="cs-result cs-in" role="status">
          <strong className={isCorrect ? "is-right" : "is-wrong"}>{isCorrect ? "Correct!" : "Not quite."}</strong>
          {result}
        </div>
      ) : (
        <div className="cs-foot is-single">
          <button type="button" className="rz-btn" onClick={submit} disabled={selected === null}>Submit Answer</button>
        </div>
      )}
    </div>
  );
};
