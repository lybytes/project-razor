import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import type { ConceptExample } from "@/data/concepts";

interface ConceptExampleCardProps {
  example: ConceptExample;
  index: number;
  /** Name of the tactic, marked on the line that uses it. */
  tactic: string;
  /** Hide the explanation behind an "Explanation" toggle (course Learn cards). */
  collapsible?: boolean;
  /** Controlled open state, so a list can keep only one explanation open. */
  open?: boolean;
  onToggle?: () => void;
}

/* Who says what, in full, with the tactic's name on the line that uses it. */
const ExampleBody = ({ example, tactic }: { example: ConceptExample; tactic: string }) => {
  // In a dialogue the last speaker is always the one making the move.
  const lines = example.dialogue?.length ? example.dialogue : [{ speaker: "Someone says", line: example.text }];
  return (
    <dl className="rz-example">
      {lines.map((d, i) => {
        const isMover = i === lines.length - 1;
        return (
          <div key={i} className={isMover ? "is-mover" : undefined}>
            <dt>
              {d.speaker}
              {isMover && <span className="rz-tactic">{tactic}</span>}
            </dt>
            <dd><InlineMarkdown text={d.line} /></dd>
          </div>
        );
      })}
    </dl>
  );
};

/* One example: the exchange, then its explanation. Shared between the library
   detail pages and the course Learn cards; the parent supplies the frame
   (a divided list), so examples don't nest box inside box. */
export const ConceptExampleCard = ({ example, index, tactic, collapsible = false, open, onToggle }: ConceptExampleCardProps) => {
  const [localOpen, setLocalOpen] = useState(!collapsible);
  const isOpen = open ?? localOpen;
  const toggle = onToggle ?? (() => setLocalOpen(o => !o));
  const explanationId = useId();

  return (
    <div className="py-4 sm:py-5 first:pt-0 last:pb-0">
      <p className="mb-3 text-sm font-medium text-muted-foreground">
        Example {index + 1}{example.dialogue?.length ? ": a conversation" : ""}
      </p>
      <ExampleBody example={example} tactic={tactic} />

      {collapsible ? (
        <>
          <button
            type="button"
            onClick={toggle}
            aria-expanded={isOpen}
            aria-controls={explanationId}
            className="mt-2 inline-flex items-center gap-1 min-h-11 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
          >
            {isOpen ? "Hide explanation" : "Explanation"}
            <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
          </button>
          {isOpen && (
            <p id={explanationId} className="bg-muted/40 px-4 py-3 text-base text-foreground/90 leading-relaxed animate-fade-up">
              <InlineMarkdown text={example.explanation} />
            </p>
          )}
        </>
      ) : (
        <p className="mt-3 bg-muted/40 px-4 py-3 text-base text-foreground/90 leading-relaxed">
          <InlineMarkdown text={example.explanation} />
        </p>
      )}
    </div>
  );
};
