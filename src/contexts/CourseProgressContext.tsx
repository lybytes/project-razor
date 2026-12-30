import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import {
  getProgress,
  completeLesson as apiCompleteLesson,
  migrateGuestProgress,
  getGauntletResults,
  saveGauntletResult,
  type ProgressEntry,
} from "@/lib/api";
import { LESSON_ORDER, getModuleIdFromLesson, isModuleUnlocked } from "@/data/courseData";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { track } from "@/lib/analytics";

/** A finished Gauntlet that hasn't reached the account yet. */
interface PendingGauntlet {
  score: number;
  /** True if any attempt since the last save passed, so a later fail can't lose the XP. */
  passed: boolean;
  /** Who earned it, so it can never be saved to someone else's account. */
  userId: string | null;
}

interface CourseProgress {
  lessonComplete: Record<string, boolean>;
  lessonStage: Record<string, number>;
  gauntletComplete: Record<string, boolean>;
  gauntletScore: Record<string, number>;
  /** Modules whose Gauntlet XP has been paid out. It is only ever paid once. */
  gauntletXpAwarded: Record<string, boolean>;
  gauntletPending: Record<string, PendingGauntlet>;
  xpTotal: number;
  conceptsUnlocked: string[];
  drillScores: Record<string, { correct: number; total: number }>;
  warzoneScores: Record<string, { correct: number; total: number }>;
}

const DEFAULT_PROGRESS: CourseProgress = {
  lessonComplete: {},
  lessonStage: {},
  gauntletComplete: {},
  gauntletScore: {},
  gauntletXpAwarded: {},
  gauntletPending: {},
  xpTotal: 0,
  conceptsUnlocked: [],
  drillScores: {},
  warzoneScores: {},
};

interface CourseProgressContextType {
  progress: CourseProgress;
  /** True once a signed-in learner's saved progress has loaded, or failed to. */
  accountProgressLoaded: boolean;
  completeLesson: (lessonId: string, concepts: string[]) => void;
  setLessonStage: (lessonId: string, stage: number) => void;
  /** Records an attempt and returns the XP it earned: only a first pass earns any. */
  completeGauntlet: (moduleId: string, score: number, passed: boolean) => number;
  saveDrillScore: (lessonId: string, correct: number, total: number) => void;
  saveWarzoneScore: (lessonId: string, correct: number, total: number) => void;
  addXP: (amount: number) => void;
  isConceptUnlocked: (concept: string) => boolean;
  isLessonUnlocked: (lessonId: string) => boolean;
  isModuleUnlocked: (moduleId: number) => boolean;
  getFurthestUnlockedLesson: () => string;
  getLessonsComplete: (moduleNum: number) => number;
  resetProgress: () => void;
  loadFromServer: () => Promise<void>;
}

const CourseProgressContext = createContext<CourseProgressContextType | null>(null);

const STORAGE_KEY = "project-razor-course-progress";
const GUEST_MIGRATED_KEY = "project-razor-guest-progress-migrated";
const GAUNTLET_XP = 500;

export const GAUNTLET_PASS_SCORE = 6;

const readStoredProgress = (stored: string): CourseProgress => {
  const saved = JSON.parse(stored) as Partial<CourseProgress>;
  const progress = { ...DEFAULT_PROGRESS, ...saved };
  if (!saved.gauntletPending) {
    // Saved before results went to the account: queue them, and count a module
    // as paid only if its score was a pass, since that's all the account pays.
    const finished = Object.keys(progress.gauntletComplete).filter(id => progress.gauntletComplete[id]);
    const passed = (id: string) => (progress.gauntletScore[id] ?? 0) >= GAUNTLET_PASS_SCORE;
    progress.gauntletXpAwarded = Object.fromEntries(finished.filter(passed).map(id => [id, true]));
    progress.gauntletPending = Object.fromEntries(
      finished.map(id => [id, { score: progress.gauntletScore[id] ?? 0, passed: passed(id), userId: null }]),
    );
  }
  return progress;
};

const withoutPending = (
  pending: CourseProgress["gauntletPending"],
  moduleId: string,
  saved: PendingGauntlet,
) => {
  const current = pending[moduleId];
  // A newer attempt may have been queued while this one was saving.
  if (!current || current.score !== saved.score || current.passed !== saved.passed) return pending;
  const { [moduleId]: _saved, ...rest } = pending;
  return rest;
};

export const CourseProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [progress, setProgress] = useState<CourseProgress>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? readStoredProgress(stored) : DEFAULT_PROGRESS;
    } catch {
      return DEFAULT_PROGRESS;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  const [accountProgressLoaded, setAccountProgressLoaded] = useState(false);

  const saveGauntlet = useCallback(async (moduleId: string, pending: PendingGauntlet) => {
    await saveGauntletResult(Number(moduleId), pending.score, pending.passed);
    setProgress(prev => ({
      ...prev,
      gauntletPending: withoutPending(prev.gauntletPending, moduleId, pending),
    }));
  }, []);

  const syncGauntlets = useCallback(async (userId: string) => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const pending = stored ? readStoredProgress(stored).gauntletPending : {};
    for (const [moduleId, entry] of Object.entries(pending)) {
      if (entry.userId === null || entry.userId === userId) await saveGauntlet(moduleId, entry);
    }

    const results = await getGauntletResults(userId);
    // Signed out or switched account while this was loading: drop it.
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user.id !== userId) return;

    setProgress(prev => {
      const next = {
        ...prev,
        gauntletComplete: { ...prev.gauntletComplete },
        gauntletScore: { ...prev.gauntletScore },
        gauntletXpAwarded: { ...prev.gauntletXpAwarded },
      };
      for (const result of results) {
        const id = String(result.module_id);
        next.gauntletComplete[id] = true;
        // An attempt still waiting to be saved is newer than the account's copy.
        if (prev.gauntletPending[id]) continue;
        next.gauntletScore[id] = result.score;
        next.gauntletXpAwarded[id] = result.xp_awarded;
      }
      return next;
    });
  }, [saveGauntlet]);

  const runLoad = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      // Carry anonymous progress into the account before reading it back, so a
      // guest who signs up part-way through never replays anything.
      if (!localStorage.getItem(GUEST_MIGRATED_KEY)) {
        const guest = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as Partial<CourseProgress>;
        const completed = Object.keys(guest.lessonComplete || {}).filter(id => guest.lessonComplete?.[id]);
        if (completed.length > 0) {
          const result = await migrateGuestProgress(
            completed.map(lessonId => {
              const drill = guest.drillScores?.[lessonId];
              const warzone = guest.warzoneScores?.[lessonId];
              const correct = (drill?.correct || 0) + (warzone?.correct || 0);
              const total = (drill?.total || 0) + (warzone?.total || 0);
              return {
                lesson_id: lessonId,
                module_id: getModuleIdFromLesson(lessonId),
                score: total > 0 ? Math.round((correct / total) * 100) : 0,
              };
            }),
          );
          // Only a real, non-duplicate persist counts — a retry that found
          // everything already migrated reports migratedCount 0 and stays
          // silent here.
          if (result.migratedCount > 0) {
            track({ name: "anon_progress_migrated", props: { lesson_count: result.migratedCount } });
          }
        }
        localStorage.setItem(GUEST_MIGRATED_KEY, "true");
      }

      const serverProgress = await getProgress();
      const lessonComplete: Record<string, boolean> = {};
      serverProgress.forEach((p: ProgressEntry) => {
        lessonComplete[p.lesson_id] = true;
      });

      setProgress((prev) => ({
        ...prev,
        lessonComplete: { ...prev.lessonComplete, ...lessonComplete },
      }));
    } catch {
      // Silently fail — offline or not logged in
    }

    try {
      await syncGauntlets(session.user.id);
    } catch {
      // Unsaved results stay queued and are retried on the next load
    }

    setAccountProgressLoaded(true);
  }, [syncGauntlets]);

  // Page load and sign-in can both ask for this at once. Taking turns keeps one
  // run's XP update from overwriting the other's.
  const loadQueue = useRef<Promise<void>>(Promise.resolve());
  const loadFromServer = useCallback(() => {
    loadQueue.current = loadQueue.current.then(runLoad).catch(() => {});
    return loadQueue.current;
  }, [runLoad]);

  useEffect(() => {
    loadFromServer();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        loadFromServer();
      } else if (event === "SIGNED_OUT") {
        // Wipe all local progress on logout so a different account signing in
        // on this browser can't inherit the previous session's XP or lesson
        // state, and the migration flag can't leave a later guest run stranded.
        // The next sign-in rehydrates cleanly from the server.
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(GUEST_MIGRATED_KEY);
        setProgress(DEFAULT_PROGRESS);
        setAccountProgressLoaded(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadFromServer]);

  const completeLesson = useCallback(async (lessonId: string, concepts: string[]) => {
    const isFirstCompletion = !progress.lessonComplete[lessonId];

    setProgress(prev => ({
      ...prev,
      lessonComplete: { ...prev.lessonComplete, [lessonId]: true },
      conceptsUnlocked: [...new Set([...prev.conceptsUnlocked, ...concepts])],
    }));

    const drillScore = progress.drillScores[lessonId];
    const warzoneScore = progress.warzoneScores[lessonId];
    const totalCorrect = (drillScore?.correct || 0) + (warzoneScore?.correct || 0);
    const totalQuestions = (drillScore?.total || 0) + (warzoneScore?.total || 0);
    const score = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const moduleId = getModuleIdFromLesson(lessonId);

      apiCompleteLesson(lessonId, moduleId, score)
        .then((result) => {
          setProgress(prev => ({ ...prev, xpTotal: prev.xpTotal + result.xp_gained }));
          if (result.current_streak > 1) {
            toast.success(`${result.current_streak} day streak!`);
          }
        })
        .catch(() => {
          // Silently fail — progress saved locally
        });
    } else if (isFirstCompletion) {
      const offlineXp = 50 + (score >= 80 ? 10 : 0);
      setProgress(prev => ({ ...prev, xpTotal: prev.xpTotal + offlineXp }));
    }
  }, [progress.lessonComplete, progress.drillScores, progress.warzoneScores]);

  const setLessonStage = useCallback((lessonId: string, stage: number) => {
    setProgress(prev => ({
      ...prev,
      lessonStage: { ...prev.lessonStage, [lessonId]: stage },
    }));
  }, []);

  const completeGauntlet = useCallback((moduleId: string, score: number, passed: boolean) => {
    const xpEarned = passed && !progress.gauntletXpAwarded[moduleId] ? GAUNTLET_XP : 0;
    setProgress(prev => ({
      ...prev,
      gauntletComplete: { ...prev.gauntletComplete, [moduleId]: true },
      gauntletScore: { ...prev.gauntletScore, [moduleId]: score },
      gauntletXpAwarded: xpEarned > 0 ? { ...prev.gauntletXpAwarded, [moduleId]: true } : prev.gauntletXpAwarded,
      xpTotal: prev.xpTotal + xpEarned,
    }));

    const save = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const pending: PendingGauntlet = {
        score,
        passed: passed || !!progress.gauntletPending[moduleId]?.passed,
        userId: session?.user.id ?? null,
      };
      setProgress(prev => ({
        ...prev,
        gauntletPending: { ...prev.gauntletPending, [moduleId]: pending },
      }));
      if (session) await saveGauntlet(moduleId, pending);
    };
    save().catch(() => {
      // Stays queued and is retried on the next load
    });

    return xpEarned;
  }, [progress.gauntletXpAwarded, progress.gauntletPending, saveGauntlet]);

  const saveDrillScore = useCallback((lessonId: string, correct: number, total: number) => {
    setProgress(prev => ({
      ...prev,
      drillScores: { ...prev.drillScores, [lessonId]: { correct, total } },
    }));
  }, []);

  const saveWarzoneScore = useCallback((lessonId: string, correct: number, total: number) => {
    setProgress(prev => ({
      ...prev,
      warzoneScores: { ...prev.warzoneScores, [lessonId]: { correct, total } },
    }));
  }, []);

  const addXP = useCallback((amount: number) => {
    setProgress(prev => ({ ...prev, xpTotal: prev.xpTotal + amount }));
  }, []);

  const isConceptUnlocked = useCallback((concept: string) => {
    return progress.conceptsUnlocked.includes(concept);
  }, [progress.conceptsUnlocked]);

  const isModuleUnlockedCallback = useCallback((moduleId: number) => {
    return isModuleUnlocked(moduleId, { gauntletComplete: progress.gauntletComplete });
  }, [progress.gauntletComplete]);

  // Lessons unlock in order, with or without an account. Module boundaries
  // also require the previous module's gauntlet.
  const isLessonUnlocked = useCallback((lessonId: string) => {
    const index = LESSON_ORDER.indexOf(lessonId);
    if (index === -1) return true;
    if (index === 0) return true;
    const previousUnlocked = !!progress.lessonComplete[LESSON_ORDER[index - 1]];
    const moduleId = getModuleIdFromLesson(lessonId);
    return previousUnlocked && isModuleUnlocked(moduleId, { gauntletComplete: progress.gauntletComplete });
  }, [progress.lessonComplete, progress.gauntletComplete]);

  const getFurthestUnlockedLesson = useCallback(() => {
    let furthest = LESSON_ORDER[0];
    for (const lessonId of LESSON_ORDER) {
      if (isLessonUnlocked(lessonId)) furthest = lessonId;
    }
    return furthest;
  }, [isLessonUnlocked]);

  const getLessonsComplete = useCallback((moduleNum: number) => {
    const lessonIds = [`${moduleNum}-1`, `${moduleNum}-2`, `${moduleNum}-3`];
    return lessonIds.filter(id => progress.lessonComplete[id]).length;
  }, [progress.lessonComplete]);

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(GUEST_MIGRATED_KEY);
  }, []);

  return (
    <CourseProgressContext.Provider value={{
      progress,
      accountProgressLoaded,
      completeLesson,
      setLessonStage,
      completeGauntlet,
      saveDrillScore,
      saveWarzoneScore,
      addXP,
      isConceptUnlocked,
      isLessonUnlocked,
      isModuleUnlocked: isModuleUnlockedCallback,
      getFurthestUnlockedLesson,
      getLessonsComplete,
      resetProgress,
      loadFromServer,
    }}>
      {children}
    </CourseProgressContext.Provider>
  );
};

export const useCourseProgress = () => {
  const ctx = useContext(CourseProgressContext);
  if (!ctx) throw new Error("useCourseProgress must be used within CourseProgressProvider");
  return ctx;
};
