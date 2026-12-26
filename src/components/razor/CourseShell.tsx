import type { ReactNode } from "react";
import { SiteHeader } from "@/components/razor/SiteHeader";
import "./course.css";

/* Page frame for every course screen (map, lessons, Gauntlet). */
export const CourseShell = ({ children }: { children: ReactNode }) => (
  <div className="rz cs">
    <SiteHeader showStart={false} />
    {children}
  </div>
);

/** Where you are within a stage: done, current (red), still to come. */
export const Segments = ({ current, total }: { current: number; total: number }) => (
  <div className="cs-segments" aria-hidden="true">
    {Array.from({ length: total }, (_, i) => (
      <i key={i} className={i < current ? "is-done" : i === current ? "is-now" : undefined} />
    ))}
  </div>
);
