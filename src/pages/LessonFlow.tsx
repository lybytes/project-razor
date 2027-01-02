import { useState, useCallback, useEffect, useRef, Fragment, type ReactNode } from "react";
import { useParams, useNavigate, Link, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { CourseLoading, CourseShell, Segments, TacticProgress } from "@/components/razor/CourseShell";
import { useCourseProgress } from "@/contexts/CourseProgressContext";
import { getLessonData, getLessonConcepts, getNextLessonId, getModuleIdFromLesson, getGauntletQuestions, modules, FIRST_LESSON_ID, LESSON_MINUTES_ESTIMATE, type DrillQuestion, type WarzonePost } from "@/data/courseData";
import { ConceptExampleCard } from "@/components/ConceptExampleCard";
import { ConceptClipCard } from "@/components/ConceptClipCard";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import { Check } from "lucide-react";
import { track } from "@/lib/analytics";
import { setPostAuthRedirect } from "@/lib/postAuthRedirect";
import { CardSteps, type StepKind } from "@/components/CardSteps";
import { PostHeader, PostCounter } from "@/components/PostCard";
import { EMPTY_TALLY, addToTally, describeTallies, type JudgedTally } from "@/lib/judgement";

const STAGES = ["Learn", "Practice", "In the Wild", "Summary"];
const LEARN_CARD_KINDS = ["hook", "name", "spot", "examples", "respond"] as const;
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);

const LessonFlow = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const { progress, accountProgressLoaded, completeLesson, setLessonStage, saveDrillScore, saveWarzoneScore, isLessonUnlocked, getFurthestUnlockedLesson } = useCourseProgress();
  const { hasSession, loading: authLoading } = useAuth();

  const lesson = getLessonData(lessonId || "");

  if (lesson && !isLessonUnlocked(lesson.id)) {
    // Don't call it locked until the login and saved progress have loaded, or a
    // refresh would send signed-in learners back to an earlier lesson.
    if (authLoading || (hasSession && !accountProgressLoaded)) return <CourseLoading />;
    return <Navigate to={`/train/lesson/${getFurthestUnlockedLesson()}`} replace />;
  }

  if (!lesson) {
    return (
      <CourseShell>
        <main className="cs-page">
          <div className="cs-app is-solo">
            <div className="cs-main">
              <h1>Lesson not found.</h1>
              <div className="cs-actions"><Link className="rz-btn" to="/train">Back to Course</Link></div>
            </div>
          </div>
        </main>
      </CourseShell>
    );
  }

  return <LessonFlowInner key={lesson.id} lesson={lesson} navigate={navigate} hasSession={hasSession} authLoading={authLoading} progress={progress} completeLesson={completeLesson} setLessonStage={setLessonStage} saveDrillScore={saveDrillScore} saveWarzoneScore={saveWarzoneScore} />;
};

interface InnerProps {
  lesson: NonNullable<ReturnType<typeof getLessonData>>;
  navigate: ReturnType<typeof useNavigate>;
  hasSession: boolean;
  authLoading: boolean;
  progress: ReturnType<typeof useCourseProgress>["progress"];
  completeLesson: ReturnType<typeof useCourseProgress>["completeLesson"];
  setLessonStage: ReturnType<typeof useCourseProgress>["setLessonStage"];
  saveDrillScore: ReturnType<typeof useCourseProgress>["saveDrillScore"];
  saveWarzoneScore: ReturnType<typeof useCourseProgress>["saveWarzoneScore"];
}

const LessonFlowInner = ({ lesson, navigate, hasSession, authLoading, progress, completeLesson, setLessonStage: setStageProgress, saveDrillScore, saveWarzoneScore }: InnerProps) => {
  const [stage, setStage] = useState(0);
  const [wasAlreadyComplete] = useState(() => !!progress.lessonComplete[lesson.id]);
  const [learnCardIndex, setLearnCardIndex] = useState(0);
  const [drillIndex, setDrillIndex] = useState(0);
  const [drillCorrect, setDrillCorrect] = useState(0);
  const [warzoneIndex, setWarzoneIndex] = useState(0);
  const [warzoneCorrect, setWarzoneCorrect] = useState(0);
  // Step 2 and 3 tallies across Practice and In the Wild. Kept in memory only:
  // XP and saved scores stay keyed to step 1, so progress storage and guest
  // migration are untouched.
  const [judged, setJudged] = useState<JudgedTally>(EMPTY_TALLY);
  // Only one example explanation open at a time; closed again on each new card.
  const [openExample, setOpenExample] = useState<number | null>(null);
  useEffect(() => setOpenExample(null), [learnCardIndex]);
  const [previewDone, setPreviewDone] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const hasMoved = useRef(false);
  const lessonStartTracked = useRef(false);

  // Every lesson opens with one intro card (welcome, the tactics it covers,
  // rough time). It's the only introductory screen inside Learn. We wait for
  // auth to resolve so guest-only copy doesn't flash for signed-in users.
  const showPreview = !previewDone;
  const lessonBegun = !authLoading && previewDone;
  const isFirstLessonForGuest = lesson.id === FIRST_LESSON_ID && !hasSession;

  // A lesson begins once per mount (the key on LessonFlowInner is the lesson
  // id, so navigating to a different lesson remounts and fires again): when
  // the learner leaves the intro card, not when it first renders.
  useEffect(() => {
    if (!lessonBegun || lessonStartTracked.current) return;
    lessonStartTracked.current = true;
    track({ name: "lesson_started", props: { lesson_id: lesson.id } });
  }, [lessonBegun, lesson.id]);

  useEffect(() => {
    // Leave the page where it is on arrival, so the site header stays in view.
    if (!hasMoved.current) {
      hasMoved.current = true;
      return;
    }
    if (!contentRef.current) return;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    contentRef.current.scrollIntoView({ block: "start", behavior: prefersReducedMotion ? "auto" : "smooth" });
  }, [stage, learnCardIndex, drillIndex, warzoneIndex, previewDone]);

  // Learn stage: each concept explains how to spot it, then shows examples.
  // After the last card comes the transition into Practice.
  const concepts = getLessonConcepts(lesson);
  // A concept with an exception ends on a "But!" card, after Ways to Respond,
  // so the fair cases come only once the learner has the normal pattern.
  const learnCards = concepts.flatMap((concept, conceptIndex) => [
    ...LEARN_CARD_KINDS.flatMap(kind => [
      { conceptIndex, kind },
      // A real-life clip, where we have one, comes once they know what to look for.
      ...(kind === "spot" && concept.clip ? [{ conceptIndex, kind: "clip" as const }] : []),
    ]),
    ...(concept.exception ? [{ conceptIndex, kind: "exception" as const }] : []),
  ]);
  const isTransitionCard = learnCardIndex >= learnCards.length;
  const currentCard = !isTransitionCard ? learnCards[learnCardIndex] : null;
  const currentConceptIndex = currentCard?.conceptIndex ?? concepts.length - 1;
  const currentCardKind = currentCard?.kind;
  const currentConcept = currentCard ? concepts[currentCard.conceptIndex] : null;
  const allFallacies = concepts.every(c => c.category === "Logical Fallacy");
  const conceptNoun = concepts.length === 1
    ? (allFallacies ? "logical fallacy" : "tactic")
    : (allFallacies ? "logical fallacies" : "tactics");

  const advanceStage = useCallback((newStage: number) => {
    setStage(newStage);
    setStageProgress(lesson.id, newStage);
  }, [lesson.id, setStageProgress]);

  const recordJudgement = (step: StepKind, correct: boolean) => {
    if (step === "move") return;
    setJudged(prev => addToTally(prev, step, correct));
  };

  const handleDrillResult = (step: StepKind, correct: boolean) => {
    if (step === "move" && correct) setDrillCorrect(prev => prev + 1);
    recordJudgement(step, correct);
  };

  const handleDrillNext = () => {
    if (drillIndex + 1 < lesson.drillQuestions.length) {
      setDrillIndex(drillIndex + 1);
    } else {
      saveDrillScore(lesson.id, drillCorrect, lesson.drillQuestions.length);
      setDrillIndex(-1);
    }
  };

  const handleWarzoneResult = (step: StepKind, correct: boolean) => {
    if (step === "move" && correct) setWarzoneCorrect(prev => prev + 1);
    recordJudgement(step, correct);
  };

  const handleWarzoneNext = () => {
    if (warzoneIndex + 1 < lesson.warzonePosts.length) {
      setWarzoneIndex(warzoneIndex + 1);
    } else {
      saveWarzoneScore(lesson.id, warzoneCorrect, lesson.warzonePosts.length);
      setWarzoneIndex(-1); // transition
    }
  };

  const finishLesson = () => {
    // Fire the 1.1-completion event only on the first real completion —
    // replaying the summary of an already-complete lesson must not count.
    if (lesson.id === "1-1" && !wasAlreadyComplete) {
      track({ name: "lesson_1_1_completed" });
    }
    completeLesson(lesson.id, lesson.concepts);
    advanceStage(3);
  };

  const isLearnCard = lessonBegun && stage === 0 && !isTransitionCard;
  const tactics = concepts.map((c, i) => ({ name: c.name, cards: learnCards.filter(card => card.conceptIndex === i).length }));
  const cardInTactic = learnCards.slice(0, learnCardIndex + 1).filter(card => card.conceptIndex === currentConceptIndex).length;

  // Position within Practice or In the Wild, for the segment bar. Learn has its
  // own, grouped by tactic.
  const position =
    !lessonBegun ? null
    : stage === 1 && drillIndex >= 0 ? { current: drillIndex, total: lesson.drillQuestions.length }
    : stage === 2 && warzoneIndex >= 0 ? { current: warzoneIndex, total: lesson.warzonePosts.length }
    : null;

  // ===== RENDER =====
  return (
    <CourseShell>
      <main className="cs-page is-lesson">
        <div className="cs-app" ref={contentRef}>
          <div className="rz-side">
            <p>Lesson {lesson.id.replace("-", ".")}</p>
            <p className="rz-side-title">{lesson.title}</p>
            <ol aria-label="Lesson stages">
              {STAGES.map((s, i) => (
                <li key={s} aria-current={i === stage ? "step" : undefined}>
                  {s}
                  {i < stage && <Check role="img" aria-label="Done" />}
                </li>
              ))}
            </ol>
          </div>

          <div className="cs-main">
            {isLearnCard && <TacticProgress tactics={tactics} current={learnCardIndex} />}
            {position && <Segments {...position} />}

            {/* LESSON INTRO */}
            {showPreview && !authLoading && (
              <div className="cs-screen cs-in" key="preview">
                <h1>{lesson.id === FIRST_LESSON_ID ? "Welcome to your first lesson!" : "Welcome back!"}</h1>
                <p className="cs-lede">
                  {lesson.id === FIRST_LESSON_ID
                    ? `In this lesson you'll learn ${numberWord(concepts.length)} common ${conceptNoun}. Here's what's coming up:`
                    : `In this lesson you'll pick up ${numberWord(concepts.length)} new ${conceptNoun}. Here's what's coming up:`}
                </p>
                <dl className="cs-coming">
                  {concepts.map(c => (
                    <div key={c.slug}>
                      <dt><span className="rz-tactic">{c.name}</span></dt>
                      <dd><InlineMarkdown text={c.oneLiner} /></dd>
                    </div>
                  ))}
                </dl>
                <div className="cs-foot is-intro">
                  <p className="cs-small">
                    About {LESSON_MINUTES_ESTIMATE} minutes.{isFirstLessonForGuest && " No sign-up required."}
                  </p>
                  <button type="button" className="rz-btn rz-btn-solid" onClick={() => setPreviewDone(true)}>Let&apos;s go</button>
                </div>
              </div>
            )}

            {/* STAGE 0: LEARN */}
            {lessonBegun && stage === 0 && isTransitionCard && (
              <UpNext title="Practice" action="Start Practice" onGo={() => advanceStage(1)}>
                Spot the move in a few quick scenarios. You&apos;ll see why after each one.
              </UpNext>
            )}

            {lessonBegun && stage === 0 && currentConcept && (
              <div className="cs-screen cs-in" key={`learn-${learnCardIndex}`}>
                {currentCardKind === "hook" && (
                  <div className="cs-centre">
                    <h2>What&apos;s wrong with this argument?</h2>
                    <blockquote className="cs-quote">&ldquo;{currentConcept.hook}&rdquo;</blockquote>
                  </div>
                )}

                {currentCardKind === "name" && (
                  <div className="cs-centre">
                    <p className="cs-soft">{currentConcept.category}</p>
                    <h2 className="cs-name"><span className="rz-tactic">{currentConcept.name}</span></h2>
                    {currentConcept.formalName && <p className="cs-small">Also known as {currentConcept.formalName}</p>}
                    <p className="cs-lede"><InlineMarkdown text={currentConcept.oneLiner} /></p>
                  </div>
                )}

                {currentCardKind === "spot" && (
                  <>
                    <h2>How to spot it</h2>
                    <Paragraphs text={currentConcept.deepDive} />
                  </>
                )}

                {currentCardKind === "clip" && currentConcept.clip && <ConceptClipCard clip={currentConcept.clip} />}

                {currentCardKind === "exception" && currentConcept.exception && (
                  <>
                    <h2>But!</h2>
                    <Paragraphs text={currentConcept.exception} />
                  </>
                )}

                {currentCardKind === "examples" && (
                  <>
                    <h2>Examples</h2>
                    <div className="cs-examples divide-y divide-border">
                      {currentConcept.examples.map((example, i) => (
                        <ConceptExampleCard
                          key={i}
                          example={example}
                          tactic={currentConcept.name}
                          index={i}
                          collapsible
                          open={openExample === i}
                          onToggle={() => setOpenExample(prev => (prev === i ? null : i))}
                        />
                      ))}
                    </div>
                  </>
                )}

                {currentCardKind === "respond" && (
                  <>
                    <h2>Ways to Respond</h2>
                    <ol className="cs-replies">
                      {currentConcept.refutation.map((strategy, i) => (
                        <li key={i}>
                          <p><InlineMarkdown text={strategy.text} /></p>
                          <blockquote>&ldquo;<InlineMarkdown text={strategy.comeback} />&rdquo;</blockquote>
                        </li>
                      ))}
                    </ol>
                  </>
                )}

                <div className="cs-foot">
                  <div>
                    {learnCardIndex > 0 && (
                      <button type="button" className="rz-textlink" onClick={() => setLearnCardIndex(learnCardIndex - 1)}>Back</button>
                    )}
                    <span className="cs-small">Card {cardInTactic} of {tactics[currentConceptIndex].cards}</span>
                  </div>
                  <button type="button" className="rz-btn" onClick={() => setLearnCardIndex(learnCardIndex + 1)}>Continue</button>
                </div>
              </div>
            )}

            {/* STAGE 1: PRACTICE */}
            {lessonBegun && stage === 1 && (drillIndex === -1 ? (
              <UpNext
                title="In the Wild"
                action="Go to In the Wild"
                onGo={() => advanceStage(2)}
                score={`Practice: ${drillCorrect}/${lesson.drillQuestions.length} moves spotted`}
              >
                Posts like the ones you&apos;d see online. They&apos;re messier than Practice, so read the context first, then name the move.
              </UpNext>
            ) : (
              <DrillView
                key={`drill-${drillIndex}`}
                question={lesson.drillQuestions[drillIndex]}
                index={drillIndex}
                total={lesson.drillQuestions.length}
                onResult={handleDrillResult}
                onNext={handleDrillNext}
              />
            ))}

            {/* STAGE 2: IN THE WILD */}
            {lessonBegun && stage === 2 && (warzoneIndex === -1 ? (
              <div className="cs-screen cs-in" key="warzone-done">
                <div className="cs-centre">
                  <h2>In the Wild done.</h2>
                  <p className="cs-lede">
                    {warzoneCorrect}/{lesson.warzonePosts.length} moves spotted. That&apos;s the lesson. Here&apos;s how you did.
                  </p>
                </div>
                <div className="cs-foot is-single">
                  <button type="button" className="rz-btn rz-btn-solid" onClick={finishLesson}>See Lesson Summary</button>
                </div>
              </div>
            ) : (
              <WarzoneView
                key={`wild-${warzoneIndex}`}
                post={lesson.warzonePosts[warzoneIndex]}
                index={warzoneIndex}
                total={lesson.warzonePosts.length}
                onResult={handleWarzoneResult}
                onNext={handleWarzoneNext}
              />
            ))}

            {/* STAGE 3: SUMMARY */}
            {lessonBegun && stage === 3 && (
              <SummaryView
                lesson={lesson}
                hasSession={hasSession}
                drillScore={progress.drillScores[lesson.id]}
                warzoneScore={progress.warzoneScores[lesson.id]}
                judged={judged}
                wasAlreadyComplete={wasAlreadyComplete}
                navigate={navigate}
              />
            )}
          </div>
        </div>
      </main>
    </CourseShell>
  );
};

const Paragraphs = ({ text }: { text: string }) => (
  <div className="cs-prose">
    {text.split("\n\n").map((para, i) => <p key={i}><InlineMarkdown text={para} /></p>)}
  </div>
);

/* The pause between stages. */
const UpNext = ({ title, action, score, onGo, children }: {
  title: string;
  action: string;
  score?: string;
  onGo: () => void;
  children: ReactNode;
}) => (
  <div className="cs-screen cs-in">
    {score && <p className="cs-soft">{score}</p>}
    <div className="cs-centre">
      <p className="cs-soft">Up next</p>
      <h2 className="cs-name">{title}</h2>
      <p className="cs-lede">{children}</p>
    </div>
    <div className="cs-foot is-single">
      <button type="button" className="rz-btn rz-btn-solid" onClick={onGo}>{action}</button>
    </div>
  </div>
);

// ===== DRILL COMPONENT =====

const DrillView = ({ question, index, total, onResult, onNext }: {
  question: DrillQuestion;
  index: number;
  total: number;
  onResult: (step: StepKind, correct: boolean) => void;
  onNext: () => void;
}) => {
  const scenarioId = `drill-scenario-${index}`;
  return (
    <div className="cs-screen cs-in">
      <p className="cs-source">Question {index + 1} of {total}</p>

      <div role="region" aria-labelledby={scenarioId}>
        {question.dialogue?.length ? (
          <dl id={scenarioId} className="rz-talk">
            {question.dialogue.map((d, i) => (
              <Fragment key={i}>
                <dt>{d.speaker}</dt>
                <dd>&ldquo;<InlineMarkdown text={d.line} />&rdquo;</dd>
              </Fragment>
            ))}
          </dl>
        ) : (
          <p id={scenarioId} className="cs-scenario">&ldquo;<InlineMarkdown text={question.scenario} />&rdquo;</p>
        )}
      </div>

      <CardSteps
        key={question.id}
        card={question}
        moveResult={<p><InlineMarkdown text={question.feedback} /></p>}
        onResult={onResult}
        onNext={onNext}
      />
    </div>
  );
};

// ===== WARZONE COMPONENT =====

const WarzoneView = ({ post, index, total, onResult, onNext }: {
  post: WarzonePost;
  index: number;
  total: number;
  onResult: (step: StepKind, correct: boolean) => void;
  onNext: () => void;
}) => (
  <div className="cs-screen cs-in">
    <p className="cs-source">Post {index + 1} of {total}</p>
    <PostHeader post={post} />
    <CardSteps
      key={post.id}
      card={post}
      moveResult={<p><InlineMarkdown text={post.explanation} /></p>}
      after={<PostCounter counter={post.counter} />}
      onResult={onResult}
      onNext={onNext}
    />
  </div>
);

// ===== SUMMARY =====

const SummaryView = ({ lesson, hasSession, drillScore, warzoneScore, judged, wasAlreadyComplete, navigate }: {
  lesson: NonNullable<ReturnType<typeof getLessonData>>;
  hasSession: boolean;
  drillScore?: { correct: number; total: number };
  warzoneScore?: { correct: number; total: number };
  judged: JudgedTally;
  wasAlreadyComplete: boolean;
  navigate: ReturnType<typeof useNavigate>;
}) => {
  const { progress } = useCourseProgress();
  const moduleId = getModuleIdFromLesson(lesson.id);
  const moduleData = modules.find(m => m.id === moduleId);
  const moduleLessonsComplete = moduleData?.lessons.every(l => progress.lessonComplete[l.id]) ?? false;
  const moduleGauntlet = getGauntletQuestions(moduleId);
  const hasGauntlet = moduleGauntlet.length > 0;
  const gauntletComplete = !!progress.gauntletComplete[String(moduleId)];
  const nextLessonId = getNextLessonId(lesson.id);
  const gauntletPending = moduleLessonsComplete && hasGauntlet && !gauntletComplete;
  const goToNextLesson = nextLessonId && !gauntletPending;

  const totalCorrect = (drillScore?.correct || 0) + (warzoneScore?.correct || 0);
  const totalQuestions = (drillScore?.total || 0) + (warzoneScore?.total || 0);
  const scorePercent = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const xpEarned = wasAlreadyComplete ? 0 : 50 + (scorePercent >= 80 ? 10 : 0);

  useEffect(() => {
    if (!hasSession) {
      track({ name: "signup_prompt_shown", props: { lesson_id: lesson.id } });
    }
  }, [hasSession, lesson.id]);

  const handleCreateAccount = () => {
    // Send the learner straight into the signup form, and after they authenticate
    // return them to the course page (not the default /account) — the course
    // page then surfaces the next unlocked lesson so they choose to continue,
    // rather than being dropped mid-flow into the next lesson automatically.
    setPostAuthRedirect("/train");
    navigate("/auth?mode=signup");
  };

  return (
    <div className="cs-screen cs-in">
      <h1>Lesson Complete!</h1>
      {totalQuestions > 0 && <p className="cs-lede">{describeTallies(totalCorrect, totalQuestions, judged)}</p>}

      <dl className="cs-stats">
        {drillScore && <div><dt>Practice moves spotted</dt><dd>{drillScore.correct}/{drillScore.total}</dd></div>}
        {warzoneScore && <div><dt>In the Wild moves spotted</dt><dd>{warzoneScore.correct}/{warzoneScore.total}</dd></div>}
        {xpEarned > 0 && <div><dt>XP earned</dt><dd>+{xpEarned}</dd></div>}
      </dl>

      <p className="cs-soft">Concepts learned:</p>
      <ul className="cs-list">
        {lesson.concepts.map(c => <li key={c}><span className="rz-tactic">{c}</span></li>)}
      </ul>

      {gauntletPending && (
        <div className="cs-wall">
          <h3>Module {moduleId} Gauntlet Unlocked!</h3>
          <p>Pass or fail, completing it unlocks the next module.</p>
          <button type="button" className="rz-btn rz-btn-solid" onClick={() => navigate(`/train/gauntlet/${moduleId}`)}>
            Start Module {moduleId} Gauntlet
          </button>
        </div>
      )}

      {!gauntletPending && (
        <div className="cs-actions">
          {goToNextLesson ? (
            <button type="button" className="rz-btn rz-btn-solid" onClick={() => navigate(`/train/lesson/${nextLessonId}`)}>Next Lesson</button>
          ) : (
            <button type="button" className="rz-btn" onClick={() => navigate("/train")}>Back to Course</button>
          )}
        </div>
      )}

      {!hasSession && (
        <div className="cs-save">
          <p>Your progress is saved in this browser. Create a free account and you can pick it up on another device.</p>
          <button type="button" className="rz-textlink" onClick={handleCreateAccount}>Create free account</button>
        </div>
      )}
    </div>
  );
};

export default LessonFlow;
