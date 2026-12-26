import { useState } from "react";
import { Link } from "react-router-dom";
import { CourseShell } from "@/components/razor/CourseShell";
import { useCourseProgress } from "@/contexts/CourseProgressContext";
import { modules, getGauntletQuestions, LESSON_MINUTES_ESTIMATE, LESSON_ORDER } from "@/data/courseData";
import { Check, Lock, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const INTRO_DISMISSED_KEY = "razor.courseIntroDismissed";

const readIntroDismissed = () => {
  try {
    return localStorage.getItem(INTRO_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
};

const firstModule = modules[0];
const firstModuleTacticCount = new Set(firstModule.lessons.flatMap(l => l.concepts)).size;

const Course = () => {
  const { progress, getLessonsComplete, isLessonUnlocked, isModuleUnlocked } = useCourseProgress();
  const { hasSession } = useAuth();
  const [introDismissed, setIntroDismissed] = useState(readIntroDismissed);

  // First-visit header: shown until dismissed, and never once a lesson is done.
  const showIntro = !introDismissed && Object.keys(progress.lessonComplete).length === 0;

  const dismissIntro = () => {
    setIntroDismissed(true);
    try {
      localStorage.setItem(INTRO_DISMISSED_KEY, "1");
    } catch {
      // Storage unavailable: the header just comes back next visit.
    }
  };

  const getLessonStatus = (lessonId: string) => {
    if (progress.lessonComplete[lessonId]) return "complete";
    const stage = progress.lessonStage[lessonId];
    if (stage !== undefined && stage > 0) return "in-progress";
    return "not-started";
  };

  // The one row to point at: the first lesson still to do, unless that module's
  // Gauntlet is what's standing in the way.
  const nextLesson = LESSON_ORDER.find(id => isLessonUnlocked(id, hasSession) && !progress.lessonComplete[id]);
  const openModules = modules.filter(m => !m.locked);
  const laterModules = modules.filter(m => m.locked);

  return (
    <CourseShell>
      <main className="cs-page">
        <header className="cs-title">
          <h1>Foundations</h1>
          <p>Master critical thinking, one lesson at a time.</p>
        </header>

        {showIntro && (
          <div className="cs-start">
            <h2>Start here.</h2>
            <p>
              Module {firstModule.id} covers {firstModuleTacticCount} of the most common tactics over {firstModule.lessons.length} lessons, about {LESSON_MINUTES_ESTIMATE} minutes each. Try lesson 1 now, no sign-up required.
            </p>
            <p>Rather browse first? <Link to="/learn">Every tactic is in the Library</Link>.</p>
            <button type="button" onClick={dismissIntro} aria-label="Dismiss"><X /></button>
          </div>
        )}

        {openModules.map(mod => {
          const unlocked = isModuleUnlocked(mod.id);
          const lessonsComplete = getLessonsComplete(mod.id);
          const moduleLessonsComplete = lessonsComplete >= mod.lessons.length;
          const gauntletSize = getGauntletQuestions(mod.id).length;
          const gauntletDone = !!progress.gauntletComplete[String(mod.id)];
          const gauntletScore = progress.gauntletScore[String(mod.id)];

          return (
            <section className="cs-module" key={mod.id} aria-labelledby={`module-${mod.id}`}>
              <div className="cs-module-text">
                <p className="cs-soft">Module {mod.id}</p>
                <h2 id={`module-${mod.id}`}>{mod.title}</h2>
                <p>{mod.description}</p>
                <p className="cs-small">
                  {unlocked ? `${lessonsComplete}/${mod.lessons.length} lessons` : `Complete Module ${mod.id - 1} Gauntlet to unlock`}
                </p>
              </div>

              <div className="cs-rows">
                {mod.lessons.map((lesson, li) => {
                  const status = getLessonStatus(lesson.id);
                  const number = `${mod.id}.${li + 1}`;
                  const text = (
                    <div>
                      <h3>{lesson.title}</h3>
                      <p>{lesson.concepts.join(", ")}</p>
                    </div>
                  );
                  if (!unlocked || !isLessonUnlocked(lesson.id, hasSession)) {
                    return (
                      <div className="cs-row is-locked" key={lesson.id}>
                        <span>{number}</span>
                        {text}
                        <Lock role="img" aria-label="Locked" />
                      </div>
                    );
                  }
                  const isComplete = status === "complete";
                  return (
                    <Link
                      className={`cs-row${lesson.id === nextLesson ? " is-next" : ""}`}
                      key={lesson.id}
                      to={`/train/lesson/${lesson.id}`}
                    >
                      <span>{isComplete ? <Check role="img" aria-label="Complete" /> : number}</span>
                      {text}
                      <span className={`rz-btn rz-btn-sm${lesson.id === nextLesson ? " rz-btn-solid" : ""}`}>
                        {isComplete ? "Review" : status === "in-progress" ? "Continue" : "Start"}
                      </span>
                    </Link>
                  );
                })}

                {gauntletSize > 0 && (moduleLessonsComplete && unlocked ? (
                  <Link className={`cs-row${gauntletDone ? "" : " is-next"}`} to={`/train/gauntlet/${mod.id}`}>
                    <span>{gauntletDone && <Check role="img" aria-label="Complete" />}</span>
                    <div>
                      <h3>Module {mod.id} Gauntlet</h3>
                      <p>{gauntletSize} posts, mixing every tactic in the module</p>
                    </div>
                    <span className={`rz-btn rz-btn-sm${gauntletDone ? "" : " rz-btn-solid"}`}>
                      {!gauntletDone ? "Start" : typeof gauntletScore === "number" ? `Score: ${gauntletScore}/${gauntletSize}` : "Completed"}
                    </span>
                  </Link>
                ) : (
                  <div className="cs-row is-locked">
                    <span />
                    <div>
                      <h3>Module {mod.id} Gauntlet</h3>
                      <p>Complete all lessons to unlock</p>
                    </div>
                    <Lock role="img" aria-label="Locked" />
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        <section className="cs-later" aria-labelledby="later">
          <div className="cs-module-text">
            <h2 id="later">Coming soon</h2>
          </div>
          <div className="cs-rows">
            {laterModules.map(mod => (
              <div className="cs-row is-locked" key={mod.id}>
                <span>{mod.id}</span>
                <div><h3>{mod.title}</h3><p>{mod.description}</p></div>
              </div>
            ))}
          </div>
        </section>

        <section className="cs-later" aria-labelledby="free-play">
          <div className="cs-module-text">
            <h2 id="free-play">Free Play</h2>
            <p>Extra practice modes for when you&apos;ve built a solid foundation. Also coming soon.</p>
          </div>
          <div className="cs-rows">
            <div className="cs-row is-locked"><span /><div><h3>Social Warzone</h3><p>Apply skills to realistic posts</p></div></div>
            <div className="cs-row is-locked"><span /><div><h3>Rapid Reasoning</h3><p>Quick-fire identification drills</p></div></div>
          </div>
        </section>
      </main>
    </CourseShell>
  );
};

export default Course;
