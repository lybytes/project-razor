import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { getCourseProgress, completeLesson as apiCompleteLesson, migrateGuestProgress, saveGauntletResult } from "@/lib/api";
import { GAUNTLET_PASS_MARK, GAUNTLET_XP, LESSON_ORDER, getModuleIdFromLesson, isModuleUnlocked } from "@/data/courseData";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { track } from "@/lib/analytics";

interface CourseProgress {
  lessonComplete: Record<string, boolean>;
  lessonStage: Record<string, number>;
  gauntletComplete: Record<string, boolean>;
  gauntletScore: Record<string, number>;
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
  xpTotal: 0,
  conceptsUnlocked: [],
  drillScores: {},
  warzoneScores: {},
};

interface CourseProgressContextType {
  progress: CourseProgress;
  completeLesson: (lessonId: string, concepts: string[]) => void;
  setLessonStage: (lessonId: string, stage: number) => void;
  completeGauntlet: (moduleId: string, score: number) => void;
  saveDrillScore: (lessonId: string, correct: number, total: number) => void;
  saveWarzoneScore: (lessonId: string, correct: number, total: number) => void;
  addXP: (amount: number) => void;
  isConceptUnlocked: (concept: string) => boolean;
  isLessonUnlocked: (lessonId: string, hasSession: boolean) => boolean;
  isModuleUnlocked: (moduleId: number) => boolean;
  getFurthestUnlockedLesson: (hasSession: boolean) => string;
  getLessonsComplete: (moduleNum: number) => number;
  resetProgress: () => void;
  loadFromServer: () => Promise<void>;
}

const CourseProgressContext = createContext<CourseProgressContextType | null>(null);

const STORAGE_KEY = "project-razor-course-progress";
const GUEST_MIGRATED_KEY = "project-razor-guest-progress-migrated";
// Which account the stored progress belongs to; absent while it is a guest's.
const OWNER_KEY = "project-razor-progress-owner";

const clearStoredProgress = () => {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(GUEST_MIGRATED_KEY);
  localStorage.removeItem(OWNER_KEY);
};

export const CourseProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [progress, setProgress] = useState<CourseProgress>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? { ...DEFAULT_PROGRESS, ...JSON.parse(stored) } : DEFAULT_PROGRESS;
    } catch {
      return DEFAULT_PROGRESS;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  const loadFromServer = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const userId = session.user.id;

    // A session that expired without a sign-out leaves its progress behind.
    // Drop it if someone else has signed in, before any of it can be saved
    // to their account.
    const owner = localStorage.getItem(OWNER_KEY);
    if (owner && owner !== userId) {
      clearStoredProgress();
      setProgress(DEFAULT_PROGRESS);
    }
    localStorage.setItem(OWNER_KEY, userId);

    try {
      // Carry anonymous progress into the account before reading it back, so a
      // guest who signs up after the free lesson never replays it.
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
            guest.xpTotal || 0,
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

      const { lessons, gauntletScores } = await getCourseProgress();
      // Signed out, or switched account, while this was loading.
      if (localStorage.getItem(OWNER_KEY) !== userId) return;

      const local = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as Partial<CourseProgress>;

      setProgress((prev) => {
        const next = {
          ...prev,
          lessonComplete: { ...prev.lessonComplete },
          gauntletComplete: { ...prev.gauntletComplete },
          gauntletScore: { ...prev.gauntletScore },
        };
        lessons.forEach((p) => {
          next.lessonComplete[p.lesson_id] = true;
        });
        Object.entries(gauntletScores).forEach(([moduleId, score]) => {
          next.gauntletComplete[moduleId] = true;
          next.gauntletScore[moduleId] = Math.max(score, prev.gauntletScore[moduleId] ?? 0);
        });
        return next;
      });

      // Save results the account is missing: gauntlets finished before results
      // were saved to accounts, or while the save couldn't get through.
      for (const moduleId of Object.keys(local.gauntletComplete || {})) {
        const score = local.gauntletScore?.[moduleId] ?? 0;
        if (local.gauntletComplete?.[moduleId] && score > (gauntletScores[moduleId] ?? -1)) {
          await saveGauntletResult(userId, moduleId, score);
        }
      }
    } catch {
      // Silently fail — offline or not logged in
    }
  }, []);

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
        clearStoredProgress();
        setProgress(DEFAULT_PROGRESS);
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

  const completeGauntlet = useCallback(async (moduleId: string, score: number) => {
    setProgress(prev => {
      const best = prev.gauntletScore[moduleId] ?? 0;
      const firstPass = score >= GAUNTLET_PASS_MARK && best < GAUNTLET_PASS_MARK;
      return {
        ...prev,
        gauntletComplete: { ...prev.gauntletComplete, [moduleId]: true },
        gauntletScore: { ...prev.gauntletScore, [moduleId]: Math.max(score, best) },
        xpTotal: prev.xpTotal + (firstPass ? GAUNTLET_XP : 0),
      };
    });

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    saveGauntletResult(session.user.id, moduleId, score).catch(() => {
      // Kept locally; loadFromServer saves it next time.
    });
  }, []);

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

  // Lessons unlock in order; the free lesson is always the entry point and
  // everything after it also needs an account. Module boundaries also
  // require the previous module's gauntlet.
  const isLessonUnlocked = useCallback((lessonId: string, hasSession: boolean) => {
    const index = LESSON_ORDER.indexOf(lessonId);
    if (index === -1) return true;
    if (index === 0) return true;
    if (!hasSession) return false;
    const previousUnlocked = !!progress.lessonComplete[LESSON_ORDER[index - 1]];
    const moduleId = getModuleIdFromLesson(lessonId);
    return previousUnlocked && isModuleUnlocked(moduleId, { gauntletComplete: progress.gauntletComplete });
  }, [progress.lessonComplete, progress.gauntletComplete]);

  const getFurthestUnlockedLesson = useCallback((hasSession: boolean) => {
    let furthest = LESSON_ORDER[0];
    for (const lessonId of LESSON_ORDER) {
      if (isLessonUnlocked(lessonId, hasSession)) furthest = lessonId;
    }
    return furthest;
  }, [isLessonUnlocked]);

  const getLessonsComplete = useCallback((moduleNum: number) => {
    const lessonIds = [`${moduleNum}-1`, `${moduleNum}-2`, `${moduleNum}-3`];
    return lessonIds.filter(id => progress.lessonComplete[id]).length;
  }, [progress.lessonComplete]);

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
    clearStoredProgress();
  }, []);

  return (
    <CourseProgressContext.Provider value={{
      progress,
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
