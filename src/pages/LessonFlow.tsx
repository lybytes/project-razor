import { useState, useCallback, useEffect, useRef } from "react";
import { useParams, useNavigate, Link, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Navigation } from "@/components/Navigation";
import { useCourseProgress } from "@/contexts/CourseProgressContext";
import { getLessonData, getLessonConcepts, getNextLessonId, getModuleIdFromLesson, getGauntletQuestions, modules, FREE_LESSON_ID, LESSON_MINUTES_ESTIMATE, type DrillQuestion, type WarzonePost } from "@/data/courseData";
import { Button } from "@/components/ui/button";
import { ConceptExampleCard } from "@/components/ConceptExampleCard";
import { ConceptClipCard } from "@/components/ConceptClipCard";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import { Check, ChevronRight, ChevronLeft, BookOpen, Target, Swords, BarChart3, Trophy, Clock } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { track } from "@/lib/analytics";
import { setPostAuthRedirect } from "@/lib/postAuthRedirect";
import { CardSteps, type StepKind } from "@/components/CardSteps";
import { PostHeader, PostCounter } from "@/components/PostCard";
import { EMPTY_TALLY, addToTally, describeTallies, type JudgedTally } from "@/lib/judgement";

const easeOut = [0.23, 1, 0.32, 1] as const;

const STAGES = ["Learn", "Practice", "In the Wild", "Summary"];
const STAGE_ICONS = [BookOpen, Target, Swords, BarChart3];
const LEARN_CARD_KINDS = ["hook", "name", "spot", "examples", "respond"] as const;
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);

const LessonFlow = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const { progress, completeLesson, setLessonStage, saveDrillScore, saveWarzoneScore, isLessonUnlocked, getFurthestUnlockedLesson, loadedAccountId } = useCourseProgress();
  const { user, hasSession, loading: authLoading } = useAuth();

  const lesson = getLessonData(lessonId || "");

  if (lesson && !isLessonUnlocked(lesson.id, hasSession)) {
    // On a direct link or refresh, the session and saved progress arrive after
    // the first render. Until they do, a lesson can look locked when it isn't.
    if (authLoading || (hasSession && loadedAccountId !== user?.id)) {
      return <p role="status" className="p-8 text-center">Loading your progress…</p>;
    }
    return <Navigate to={`/train/lesson/${getFurthestUnlockedLesson(hasSession)}`} replace />;
  }

  if (!lesson) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-foreground text-lg">Lesson not found.</p>
          <Button asChild className="mt-4"><Link to="/train">Back to Course</Link></Button>
        </div>
      </div>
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
  const [learnDirection, setLearnDirection] = useState(1);
  // Only one example explanation open at a time; closed again on each new card.
  const [openExample, setOpenExample] = useState<number | null>(null);
  useEffect(() => setOpenExample(null), [learnCardIndex]);
  const [previewDone, setPreviewDone] = useState(false);
  const contentRef = useRef<HTMLElement>(null);
  const lessonStartTracked = useRef(false);

  // Every lesson opens with one intro card (welcome, the tactics it covers,
  // rough time). It's the only introductory screen inside Learn. We wait for
  // auth to resolve so guest-only copy doesn't flash for signed-in users.
  const showPreview = !previewDone;
  const lessonBegun = !authLoading && previewDone;
  const isFreeLessonForGuest = lesson.id === FREE_LESSON_ID && !hasSession;

  // A lesson begins once per mount (the key on LessonFlowInner is the lesson
  // id, so navigating to a different lesson remounts and fires again): when
  // the learner leaves the intro card, not when it first renders.
  useEffect(() => {
    if (!lessonBegun || lessonStartTracked.current) return;
    lessonStartTracked.current = true;
    track({ name: "lesson_started", props: { lesson_id: lesson.id } });
  }, [lessonBegun, lesson.id]);

  useEffect(() => {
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

  // ===== RENDER =====
  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main ref={contentRef} className="container mx-auto px-4 py-6 sm:py-10 max-w-2xl scroll-mt-24">
        {/* Stage Indicator */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-3 mb-6 sm:mb-10">
          {STAGES.map((s, i) => {
            const Icon = STAGE_ICONS[i];
            const isActive = i === stage;
            const isCompleted = i < stage;
            return (
              <div key={s} className="flex items-center gap-2">
                <div className="relative flex items-center gap-1.5 h-8 px-3 sm:px-4 rounded-full text-xs font-semibold border border-transparent">
                  {isActive && (
                    <motion.div
                      layoutId="stage-pill"
                      className="absolute inset-0 rounded-full bg-primary/15 border border-primary/20"
                      initial={false}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <Icon className={`w-3.5 h-3.5 relative z-10 ${isActive ? "text-primary" : isCompleted ? "text-success" : "text-muted-foreground"}`} />
                  <span className={`hidden sm:inline relative z-10 ${isActive ? "text-primary" : isCompleted ? "text-success" : "text-muted-foreground"}`}>
                    {s}
                  </span>
                </div>
                {i < STAGES.length - 1 && (
                  <motion.div
                    className="h-px"
                    initial={false}
                    animate={{
                      width: i < stage ? 24 : 16,
                      backgroundColor: i < stage ? "hsl(var(--success) / 0.5)" : "hsl(var(--border))",
                    }}
                    transition={{ duration: 0.3, ease: easeOut }}
                  />
                )}
              </div>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
        {/* LESSON INTRO */}
        {showPreview && !authLoading && (
          <motion.div
            key="preview"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.98 }}
            transition={{ duration: 0.35, ease: easeOut }}
            className="rounded-xl border border-border bg-card p-6 sm:p-10"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
              Lesson {lesson.id.replace("-", ".")} · {lesson.title}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-4 tracking-tight">
              {lesson.id === FREE_LESSON_ID ? "Welcome to your first lesson!" : "Welcome back!"}
            </h1>
            <p className="text-base sm:text-lg text-foreground/80 leading-relaxed mb-5">
              {lesson.id === FREE_LESSON_ID
                ? `In this lesson you'll learn ${numberWord(concepts.length)} common ${conceptNoun}. Here's what's coming up:`
                : `In this lesson you'll pick up ${numberWord(concepts.length)} new ${conceptNoun}. Here's what's coming up:`}
            </p>
            <ul className="space-y-3 mb-6">
              {concepts.map(c => (
                <li key={c.slug} className="flex gap-3">
                  <Check className="w-4 h-4 text-primary mt-1 shrink-0" />
                  <span className="text-base text-foreground/90 leading-relaxed">
                    <span className="font-semibold text-foreground">{c.name}.</span> <InlineMarkdown text={c.oneLiner} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <Clock className="w-4 h-4" /> About {LESSON_MINUTES_ESTIMATE} minutes
            </p>
            {isFreeLessonForGuest && (
              <p className="text-sm text-muted-foreground">No sign-up required.</p>
            )}
            <Button size="lg" className="w-full sm:w-auto mt-6 sm:mt-8" onClick={() => setPreviewDone(true)}>
              Let&apos;s go <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </motion.div>
        )}

        {/* STAGE 0: LEARN */}
        {lessonBegun && stage === 0 && (
          <motion.div
            key="learn"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.98 }}
            transition={{ duration: 0.35, ease: easeOut }}
          >
            <AnimatePresence mode="wait">
              {isTransitionCard ? (
                <motion.div
                  key="transition"
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: easeOut }}
                  className="text-center py-10 sm:py-16 rounded-xl border border-border bg-card p-6 sm:p-10"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">Up next</p>
                  <p className="text-xl sm:text-2xl font-bold text-foreground mb-3">Practice</p>
                  <p className="text-base sm:text-lg text-muted-foreground max-w-md mx-auto">
                    Spot the move in a few quick scenarios. You&apos;ll see why after each one.
                  </p>
                  <Button size="lg" onClick={() => advanceStage(1)} className="mt-6 sm:mt-8">
                    Start Practice <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </motion.div>
              ) : currentConcept && (
                <motion.div
                  key={learnCardIndex}
                  initial={{ opacity: 0, y: learnDirection * 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: learnDirection * -16, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: easeOut }}
                  className="min-h-[360px] sm:min-h-[420px] flex flex-col rounded-xl border border-border bg-card p-5 sm:p-8"
                >
                  {currentCardKind === "hook" && (
                    <div className="flex-1 flex flex-col items-center justify-center text-center px-2 sm:px-4">
                      <p className="text-xl sm:text-2xl md:text-3xl text-foreground font-medium italic leading-relaxed max-w-lg">
                        &ldquo;{currentConcept.hook}&rdquo;
                      </p>
                      <p className="text-muted-foreground mt-8 text-base">What&apos;s wrong with this argument?</p>
                    </div>
                  )}

                  {currentCardKind === "name" && (
                    <div className="flex-1 flex flex-col items-center justify-center text-center px-2 sm:px-4">
                      <span className="inline-flex h-7 items-center px-4 rounded-full text-xs font-semibold bg-primary/15 text-primary mb-4 sm:mb-5">
                        {currentConcept.category}
                      </span>
                      <h2 className={`text-3xl sm:text-4xl md:text-5xl font-bold text-foreground tracking-tight ${currentConcept.formalName ? "mb-2" : "mb-4 sm:mb-5"}`}>{currentConcept.name}</h2>
                      {currentConcept.formalName && (
                        <p className="text-sm text-muted-foreground mb-4 sm:mb-5">Also known as {currentConcept.formalName}</p>
                      )}
                      <p className="text-base sm:text-lg md:text-xl text-foreground/80 max-w-md leading-relaxed"><InlineMarkdown text={currentConcept.oneLiner} /></p>
                    </div>
                  )}

                  {currentCardKind === "spot" && (
                    <div className="flex-1">
                      <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-4 sm:mb-6">How to spot it</h3>
                      <div className="space-y-4">
                        {currentConcept.deepDive.split("\n\n").map((para, i) => (
                          <p key={i} className="text-base sm:text-lg text-foreground/85 leading-relaxed [&_strong]:text-primary"><InlineMarkdown text={para} /></p>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentCardKind === "clip" && currentConcept.clip && (
                    <ConceptClipCard clip={currentConcept.clip} />
                  )}

                  {currentCardKind === "exception" && currentConcept.exception && (
                    <div className="flex-1">
                      <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-4 sm:mb-6">But!</h3>
                      <div className="space-y-4">
                        {currentConcept.exception.split("\n\n").map((para, i) => (
                          <p key={i} className="text-base sm:text-lg text-foreground/85 leading-relaxed [&_strong]:text-primary"><InlineMarkdown text={para} /></p>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentCardKind === "examples" && (
                    <div className="flex-1">
                      <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-4 sm:mb-6">Examples</h3>
                      <div className="divide-y divide-border/60">
                        {currentConcept.examples.map((example, i) => (
                          <ConceptExampleCard
                            key={i}
                            example={example}
                            index={i}
                            collapsible
                            open={openExample === i}
                            onToggle={() => setOpenExample(prev => (prev === i ? null : i))}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {currentCardKind === "respond" && (
                    <div className="flex-1">
                      <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-4 sm:mb-6">Ways to Respond</h3>
                      <ol className="space-y-6">
                        {currentConcept.refutation.map((strategy, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="text-sm font-bold text-primary w-5 shrink-0 pt-1">{i + 1}</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-base sm:text-lg font-semibold text-foreground leading-relaxed">
                                <InlineMarkdown text={strategy.text} />
                              </p>
                              <p className="mt-2 border-l-2 border-primary/50 pl-4 text-base text-foreground/80 italic leading-relaxed">
                                &ldquo;<InlineMarkdown text={strategy.comeback} />&rdquo;
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  <div className="mt-6 sm:mt-8 flex justify-between items-center pt-4 border-t border-border/50">
                    <div className="flex items-center gap-3">
                      {learnCardIndex > 0 && (
                        <Button variant="ghost" size="sm" onClick={() => { setLearnDirection(-1); setLearnCardIndex(learnCardIndex - 1); }}>
                          <ChevronLeft className="w-4 h-4 mr-1" /> Back
                        </Button>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {currentConceptIndex + 1}/{concepts.length} concepts
                      </span>
                    </div>
                    <Button onClick={() => { setLearnDirection(1); setLearnCardIndex(learnCardIndex + 1); }}>
                      Continue <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* STAGE 1: DRILL */}
        {lessonBegun && stage === 1 && (
          <motion.div
            key="drill"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.98 }}
            transition={{ duration: 0.35, ease: easeOut }}
          >
            <AnimatePresence mode="wait">
              {drillIndex === -1 ? (
                <motion.div
                  key="drill-done"
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: easeOut }}
                  className="text-center py-10 sm:py-16 rounded-xl border border-border bg-card p-6 sm:p-10"
                >
                  <p className="text-sm text-muted-foreground mb-6">
                    Practice: {drillCorrect}/{lesson.drillQuestions.length} moves spotted
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">Up next</p>
                  <p className="text-xl sm:text-2xl font-bold text-foreground mb-3">In the Wild</p>
                  <p className="text-base sm:text-lg text-muted-foreground max-w-md mx-auto mb-6 sm:mb-8">
                    Posts like the ones you&apos;d see online. They&apos;re messier than Practice, so read the context first, then name the move.
                  </p>
                  <Button size="lg" onClick={() => advanceStage(2)}>
                    Go to In the Wild <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key={drillIndex}
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: easeOut }}
                >
                  <DrillView
                    question={lesson.drillQuestions[drillIndex]}
                    index={drillIndex}
                    total={lesson.drillQuestions.length}
                    onResult={handleDrillResult}
                    onNext={handleDrillNext}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* STAGE 2: WARZONE */}
        {lessonBegun && stage === 2 && (
          <motion.div
            key="warzone"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.98 }}
            transition={{ duration: 0.35, ease: easeOut }}
          >
            <AnimatePresence mode="wait">
              {warzoneIndex === -1 ? (
                <motion.div
                  key="warzone-done"
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: easeOut }}
                  className="text-center py-10 sm:py-16 rounded-xl border border-border bg-card p-6 sm:p-10"
                >
                  <p className="text-xl sm:text-2xl font-bold text-foreground mb-3">In the Wild done.</p>
                  <p className="text-lg text-muted-foreground mb-2">
                    {warzoneCorrect}/{lesson.warzonePosts.length} moves spotted
                  </p>
                  <p className="text-muted-foreground mb-6">That&apos;s the lesson. Here&apos;s how you did.</p>
                  <Button size="lg" onClick={finishLesson}>
                    See Lesson Summary <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key={warzoneIndex}
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: easeOut }}
                >
                  <WarzoneView
                    post={lesson.warzonePosts[warzoneIndex]}
                    index={warzoneIndex}
                    total={lesson.warzonePosts.length}
                    onResult={handleWarzoneResult}
                    onNext={handleWarzoneNext}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* STAGE 3: SUMMARY */}
        {lessonBegun && stage === 3 && (
          <motion.div
            key="summary"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.98 }}
            transition={{ duration: 0.35, ease: easeOut }}
          >
            <SummaryView
              lesson={lesson}
              hasSession={hasSession}
              drillScore={progress.drillScores[lesson.id]}
              warzoneScore={progress.warzoneScores[lesson.id]}
              judged={judged}
              wasAlreadyComplete={wasAlreadyComplete}
              navigate={navigate}
            />
          </motion.div>
        )}
        </AnimatePresence>
      </main>
    </div>
  );
};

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
    <div className="rounded-xl border border-border bg-card p-5 sm:p-8">
      <p className="text-sm text-muted-foreground mb-6">Question {index + 1} of {total}</p>

      <div
        role="region"
        aria-labelledby={scenarioId}
        className="rounded-xl bg-muted/30 border border-border p-4 sm:p-6 mb-4 sm:mb-6"
      >
        {question.dialogue?.length ? (
          <div id={scenarioId} className="space-y-2">
            {question.dialogue.map((d, i) => (
              <p key={i} className="text-foreground text-sm sm:text-base leading-relaxed">
                <span className="font-semibold text-muted-foreground">{d.speaker}:</span>{" "}
                <InlineMarkdown text={d.line} />
              </p>
            ))}
          </div>
        ) : (
          <p id={scenarioId} className="text-foreground font-medium text-sm sm:text-base leading-relaxed italic">&ldquo;<InlineMarkdown text={question.scenario} />&rdquo;</p>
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
  <div className="rounded-xl border border-border bg-card p-5 sm:p-8">
    <p className="text-sm text-muted-foreground mb-6">Post {index + 1} of {total}</p>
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
  const goToNextLesson = nextLessonId && hasSession && !gauntletPending;

  const totalCorrect = (drillScore?.correct || 0) + (warzoneScore?.correct || 0);
  const totalQuestions = (drillScore?.total || 0) + (warzoneScore?.total || 0);
  const scorePercent = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const xpEarned = wasAlreadyComplete ? 0 : 50 + (scorePercent >= 80 ? 10 : 0);

  const wallVisible = !hasSession && !!nextLessonId;

  useEffect(() => {
    if (wallVisible) {
      track({ name: "signup_wall_shown", props: { lesson_id: lesson.id } });
    }
  }, [wallVisible, lesson.id]);

  const handleCreateAccount = () => {
    // Send the learner straight into the signup form, and after they authenticate
    // return them to the course page (not the default /account) — the course
    // page then surfaces the next unlocked lesson so they choose to continue,
    // rather than being dropped mid-flow into the next lesson automatically.
    setPostAuthRedirect("/train");
    navigate("/auth?mode=signup");
  };

  return (
    <div className="animate-fade-up text-center py-6 sm:py-10 rounded-xl border border-border bg-card p-5 sm:p-8">
      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-success/15 flex items-center justify-center mx-auto mb-4 sm:mb-6">
        <Check className="w-7 h-7 sm:w-8 sm:h-8 text-success" />
      </div>
      <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4 sm:mb-6 tracking-tight">Lesson Complete!</h2>

      <div className="bg-card/60 border border-border/50 rounded-xl p-4 sm:p-6 mb-4 sm:mb-6 text-left max-w-md mx-auto">
        <p className="text-sm text-muted-foreground mb-3 font-medium">Concepts learned:</p>
        <ul className="space-y-2">
          {lesson.concepts.map(c => (
            <li key={c} className="flex items-center gap-2 text-foreground text-sm">
              <Check className="w-4 h-4 text-success" /> {c}
            </li>
          ))}
        </ul>

        <div className="border-t border-border/50 mt-4 pt-4 space-y-2">
          {totalQuestions > 0 && (
            <p className="text-sm text-foreground font-medium mb-3">{describeTallies(totalCorrect, totalQuestions, judged)}</p>
          )}
          {drillScore && (
            <p className="text-sm text-muted-foreground">Practice: <span className="text-foreground font-medium">{drillScore.correct}/{drillScore.total}</span> moves spotted</p>
          )}
          {warzoneScore && (
            <p className="text-sm text-muted-foreground">In the Wild: <span className="text-foreground font-medium">{warzoneScore.correct}/{warzoneScore.total}</span> moves spotted</p>
          )}
          {xpEarned > 0 && (
            <p className="text-sm text-primary font-medium">+{xpEarned} XP earned</p>
          )}
        </div>
      </div>

      {!hasSession && nextLessonId && (
        <div className="bg-primary/10 border border-primary/30 rounded-xl p-5 sm:p-6 mb-4 sm:mb-6 max-w-md mx-auto text-left">
          <p className="text-foreground font-semibold mb-1">
            You&apos;ve just learned {lesson.concepts.length} new tactic{lesson.concepts.length > 1 ? "s" : ""}.
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            Create a free account to unlock the rest of the course — your progress and XP from this lesson carry over.
          </p>
          <Button className="w-full" onClick={handleCreateAccount}>
            Create free account <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      )}

      {gauntletPending && hasSession && (
        <div className="bg-warning/10 border border-warning/30 rounded-xl p-4 mb-6 max-w-md mx-auto">
          <Trophy className="w-6 h-6 text-warning mx-auto mb-2" />
          <p className="text-warning font-semibold">Module {moduleId} Gauntlet Unlocked!</p>
          <p className="text-sm text-muted-foreground mt-1">Pass or fail, completing it unlocks the next module.</p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        {goToNextLesson && (
          <Button onClick={() => navigate(`/train/lesson/${nextLessonId}`)}>
            Next Lesson <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        )}
        {gauntletPending && hasSession && (
          <Button onClick={() => navigate(`/train/gauntlet/${moduleId}`)} className="bg-warning text-warning-foreground hover:bg-warning/90">
            Start Module {moduleId} Gauntlet <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        )}
        {!goToNextLesson && !gauntletPending && hasSession && (
          <Button onClick={() => navigate("/train")}>
            Back to Course
          </Button>
        )}
        {!hasSession && (
          <Button variant="outline" onClick={() => navigate("/train")}>
            Back to Course
          </Button>
        )}
      </div>
    </div>
  );
};

export default LessonFlow;
