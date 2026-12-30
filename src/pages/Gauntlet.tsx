import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { CourseLoading, CourseShell, Segments } from "@/components/razor/CourseShell";
import { useAuth } from "@/contexts/AuthContext";
import { GAUNTLET_PASS_SCORE, useCourseProgress } from "@/contexts/CourseProgressContext";
import { getGauntletQuestions, modules, getNextLessonId, type WarzonePost } from "@/data/courseData";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import { CardSteps, type StepKind } from "@/components/CardSteps";
import { PostHeader, PostCounter } from "@/components/PostCard";
import { EMPTY_TALLY, addToTally, describeTallies, type JudgedTally } from "@/lib/judgement";

const Gauntlet = () => {
  const { moduleId: moduleIdParam } = useParams<{ moduleId: string }>();
  const moduleId = moduleIdParam || "1";
  const moduleNum = parseInt(moduleId, 10) || 1;
  const navigate = useNavigate();
  const { hasSession, loading: authLoading } = useAuth();
  const { progress, accountProgressLoaded, completeGauntlet, isModuleUnlocked } = useCourseProgress();
  const questions = getGauntletQuestions(moduleNum);

  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);
  const [missedConcepts, setMissedConcepts] = useState<string[]>([]);
  const [judged, setJudged] = useState<JudgedTally>(EMPTY_TALLY);
  const contentRef = useRef<HTMLDivElement>(null);
  const hasMoved = useRef(false);

  useEffect(() => {
    // Leave the page where it is on arrival, so the site header stays in view.
    if (!hasMoved.current) {
      hasMoved.current = true;
      return;
    }
    if (!contentRef.current) return;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    contentRef.current.scrollIntoView({ block: "start", behavior: prefersReducedMotion ? "auto" : "smooth" });
  }, [currentIndex, started, finished]);

  const moduleData = modules.find(m => m.id === moduleNum);
  const moduleLessonsComplete = moduleData?.lessons.every(l => progress.lessonComplete[l.id]) ?? false;
  const nextLessonId = moduleData ? getNextLessonId(moduleData.lessons[moduleData.lessons.length - 1]?.id) : null;

  if (questions.length === 0) {
    return (
      <CourseShell>
        <main className="cs-page is-lesson">
          <div className="cs-app is-solo">
            <div className="cs-main">
              <div className="cs-centre">
                <h1>Gauntlet Unavailable</h1>
                <p className="cs-lede">There is no gauntlet for this module yet.</p>
                <div className="cs-actions"><Link className="rz-btn" to="/train">Back to Course</Link></div>
              </div>
            </div>
          </div>
        </main>
      </CourseShell>
    );
  }

  if (!moduleLessonsComplete) {
    if (authLoading || (hasSession && !accountProgressLoaded)) return <CourseLoading />;
    return (
      <CourseShell>
        <main className="cs-page is-lesson">
          <div className="cs-app is-solo">
            <div className="cs-main">
              <div className="cs-centre">
                <h1>Gauntlet Locked</h1>
                <p className="cs-lede">
                  Complete all {moduleData?.lessons.length ?? 0} lessons in Module {moduleNum} to unlock this Gauntlet.
                </p>
                <div className="cs-actions"><Link className="rz-btn" to="/train">Back to Course</Link></div>
              </div>
            </div>
          </div>
        </main>
      </CourseShell>
    );
  }

  const handleRestart = () => {
    setStarted(true);
    setFinished(false);
    setCurrentIndex(0);
    setCorrectCount(0);
    setMissedConcepts([]);
    setJudged(EMPTY_TALLY);
  };

  // Pass/fail and XP stay keyed to step 1 (naming the move); steps 2 and 3
  // only feed the results summary.
  const handleResult = (step: StepKind, correct: boolean) => {
    const post = questions[currentIndex];
    if (step !== "move") {
      setJudged(prev => addToTally(prev, step, correct));
    } else if (correct) {
      setCorrectCount(prev => prev + 1);
    } else {
      const correctAnswer = post.options[post.correctIndex];
      setMissedConcepts(prev => [...new Set([...prev, correctAnswer])]);
    }
  };

  const post = questions[currentIndex];

  const passed = correctCount >= GAUNTLET_PASS_SCORE;

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setXpEarned(completeGauntlet(moduleId, correctCount, passed));
      setFinished(true);
    }
  };

  const totalQuestions = questions.length;
  const nextModule = modules.find(m => m.id === moduleNum + 1);
  const nextModuleUnlocked = nextModule ? isModuleUnlocked(nextModule.id) : false;

  const results = (
    <dl className="cs-stats">
      <div><dt>Moves spotted</dt><dd>{correctCount}/{totalQuestions}</dd></div>
      {judged.verdictTotal > 0 && <div><dt>Judged correctly</dt><dd>{judged.verdictCorrect}/{judged.verdictTotal}</dd></div>}
      {xpEarned > 0 && <div><dt>XP earned</dt><dd>+{xpEarned}</dd></div>}
    </dl>
  );

  return (
    <CourseShell>
      <main className="cs-page is-lesson">
        <div className="cs-app is-solo" ref={contentRef}>
          <div className="cs-main">
            {!started && !finished && (
              <div className="cs-screen cs-in">
                <div className="cs-centre">
                  <p className="cs-soft">Module {moduleNum}</p>
                  <h1 className="cs-name">Gauntlet</h1>
                  <p className="cs-lede">{questions.length} posts, mixing every tactic from Module {moduleNum}. They&apos;re messier than the lessons, so read the context first.</p>
                  <p className="cs-lede">Pass or fail, finishing it unlocks the next module.</p>
                </div>
                <div className="cs-foot is-single">
                  <button type="button" className="rz-btn rz-btn-solid" onClick={() => setStarted(true)}>Begin Gauntlet</button>
                </div>
              </div>
            )}

            {started && !finished && (
              <>
                <Segments current={currentIndex} total={totalQuestions} />
                <div className="cs-screen cs-in" key={currentIndex}>
                  <p className="cs-source">Question {currentIndex + 1} of {totalQuestions}</p>
                  <PostHeader post={post} />
                  <CardSteps
                    key={post.id}
                    card={post}
                    moveResult={<p><InlineMarkdown text={post.explanation} /></p>}
                    after={<PostCounter counter={post.counter} />}
                    nextLabel={currentIndex + 1 < questions.length ? "Next" : "See Results"}
                    onResult={handleResult}
                    onNext={handleNext}
                  />
                </div>
              </>
            )}

            {finished && (
              <div className="cs-screen cs-in">
                {passed && <p className="cs-soft">Module {moduleNum} complete</p>}
                <h1 className="cs-name">{passed ? moduleData?.title : "Keep going"}</h1>
                <p className="cs-lede">
                  {passed ? "You passed the gauntlet." : `You need ${GAUNTLET_PASS_SCORE}/${totalQuestions} to pass. Review the missed concepts and try again.`}{" "}
                  {describeTallies(correctCount, totalQuestions, judged)}
                </p>
                {results}

                {missedConcepts.length > 0 && (
                  <>
                    <p className="cs-soft">{passed ? "Still worth reviewing:" : "Concepts to review:"}</p>
                    <ul className="cs-list">{missedConcepts.map(c => <li key={c}>{c}</li>)}</ul>
                  </>
                )}

                <div className="cs-actions">
                  {passed && nextModuleUnlocked && nextModule ? (
                    <button type="button" className="rz-btn rz-btn-solid" onClick={() => navigate(`/train/lesson/${nextModule.lessons[0]?.id}`)}>
                      Start Module {nextModule.id}: {nextModule.title}
                    </button>
                  ) : passed && nextLessonId ? (
                    <button type="button" className="rz-btn rz-btn-solid" onClick={() => navigate(`/train/lesson/${nextLessonId}`)}>Continue Training</button>
                  ) : null}
                  <button type="button" className={`rz-btn${passed ? "" : " rz-btn-solid"}`} onClick={handleRestart}>
                    {passed ? "Replay Gauntlet" : "Try Again"}
                  </button>
                  <button type="button" className="rz-btn rz-btn-quiet" onClick={() => navigate("/train")}>Back to Course</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </CourseShell>
  );
};

export default Gauntlet;
