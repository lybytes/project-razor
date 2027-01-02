import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { SiteHeader } from "@/components/razor/SiteHeader";
import "./course.css";

/* Page frame for every course screen (map, lessons, Gauntlet). */
export const CourseShell = ({ children }: { children: ReactNode }) => (
  <div className="rz cs">
    <SiteHeader showStart={false} />
    {children}
  </div>
);

/** Where you are within a stage: done (grey), current (white), still to come. */
export const Segments = ({ current, total }: { current: number; total: number }) => (
  <div className="cs-segments" aria-hidden="true">
    {Array.from({ length: total }, (_, i) => (
      <i key={i} className={i < current ? "is-done" : i === current ? "is-now" : undefined} />
    ))}
  </div>
);

/** Learn's progress: one labelled group of segments per tactic, so it's clear
    how many there are and which one you're on. */
export const TacticProgress = ({ tactics, current }: {
  tactics: { name: string; cards: number }[];
  /** Index of the current card across all tactics. */
  current: number;
}) => {
  let start = 0;
  return (
    <ol className="cs-tactics" aria-label="Tactics in this lesson">
      {tactics.map(({ name, cards }, t) => {
        const first = start;
        start += cards;
        const isDone = current >= first + cards;
        const isNow = current >= first && !isDone;
        return (
          <li key={name} className={isDone ? "is-done" : isNow ? "is-now" : undefined} aria-current={isNow ? "step" : undefined}>
            <span>
              {t + 1}. {name}
              {isDone && <Check role="img" aria-label="Done" />}
            </span>
            <div aria-hidden="true">
              {Array.from({ length: cards }, (_, i) => (
                <i key={i} className={first + i < current ? "is-done" : first + i === current ? "is-now" : undefined} />
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

/** Shown while the login and saved progress load, before deciding what's locked. */
export const CourseLoading = () => (
  <CourseShell>
    <main className="cs-page">
      <div className="cs-app is-solo">
        <div className="cs-main">
          <p className="cs-soft" role="status">Loading your progress…</p>
        </div>
      </div>
    </main>
  </CourseShell>
);
