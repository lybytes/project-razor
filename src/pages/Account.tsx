import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { getUserStats, getProgress, type UserStats, type ProgressEntry } from "@/lib/api";
import { modules } from "@/data/courseData";
import { validateDisplayName } from "@/lib/utils";
import { PageShell } from "@/components/PageShell";
import { Field } from "@/components/razor/Field";

const Account = () => {
  const { user, hasSession, loading: authLoading, logout, updateDisplayName } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [completedLessons, setCompletedLessons] = useState<ProgressEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(user?.display_name || "");
  const [savingName, setSavingName] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !hasSession) {
      setLoading(false);
      navigate("/auth");
    }
  }, [hasSession, authLoading, navigate]);

  useEffect(() => {
    if (hasSession) {
      fetchData();
    }
  }, [hasSession]);

  useEffect(() => {
    if (user?.display_name) {
      setNameInput(user.display_name);
    }
  }, [user?.display_name]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const timeout = new Promise<never>((_, reject) => {
        window.setTimeout(() => reject(new Error("Account data request timed out")), 10000);
      });
      const [statsData, progressData] = await Promise.race([
        Promise.all([
          getUserStats(),
          getProgress(),
        ]),
        timeout,
      ]);
      setStats(statsData);
      setCompletedLessons(progressData);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load account data";
      setError(message);
      toast.error("Failed to load account data");
    }
    setLoading(false);
  };

  const handleSignOut = () => {
    logout();
    toast.success("Signed out successfully");
    navigate("/");
  };

  const handleSaveName = async () => {
    setSavingName(true);
    try {
      await updateDisplayName(nameInput);
      toast.success("Display name updated");
      setEditingName(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update display name";
      toast.error(message);
    } finally {
      setSavingName(false);
    }
  };

  if (authLoading || (hasSession && loading)) {
    return (
      <PageShell showStart={false}>
        <p role="status" className="pg-lede">Loading your account…</p>
      </PageShell>
    );
  }

  if (!hasSession) return null;

  if (error || !stats) {
    return (
      <PageShell showStart={false}>
        <h1>Account unavailable</h1>
        <p className="pg-lede">{error || "We couldn't load your account data."}</p>
        <div className="pg-row pg-gap">
          <button type="button" className="rz-btn rz-btn-solid" onClick={fetchData}>Try Again</button>
        </div>
      </PageShell>
    );
  }

  const displayName = user?.display_name || stats.display_name || "User";
  const nameError = validateDisplayName(nameInput);

  const moduleProgress = modules
    .filter((m) => m.lessons.length > 0)
    .map((mod) => ({
      ...mod,
      completed: completedLessons.filter((p) => p.module_id === mod.id).length,
      total: mod.lessons.length,
    }));

  const days = (n: number) => <dd>{n}<span>{n === 1 ? "day" : "days"}</span></dd>;

  return (
    <PageShell showStart={false}>
      <header className="pg-who">
        {editingName ? (
          <form
            className="pg-rename"
            onSubmit={(e) => {
              e.preventDefault();
              if (nameError === null) handleSaveName();
            }}
          >
            <Field
              id="display-name"
              label="Display name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={30}
              disabled={savingName}
              error={nameError ?? undefined}
              autoFocus
            />
            <div>
              <button type="submit" className="rz-btn rz-btn-solid" disabled={savingName || nameError !== null}>Save</button>
              <button
                type="button"
                className="rz-btn rz-btn-quiet"
                onClick={() => { setEditingName(false); setNameInput(displayName); }}
                disabled={savingName}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div>
            <h1>{displayName}</h1>
            <p className="pg-lede">{stats.email}</p>
            <button type="button" className="rz-textlink" onClick={() => setEditingName(true)}>Edit name</button>
          </div>
        )}
        <button type="button" className="rz-btn" onClick={handleSignOut}>Sign Out</button>
      </header>

      {user && !user.email_confirmed && (
        <div className="pg-notice">
          <strong>Please confirm your email</strong>
          Your course progress is not affected, but some account features may be limited until you confirm.
        </div>
      )}

      <dl className="pg-stats">
        <div><dt>Current streak</dt>{days(stats.current_streak)}</div>
        <div><dt>Longest streak</dt>{days(stats.longest_streak)}</div>
        <div><dt>Lessons completed</dt><dd>{stats.lessons_completed}</dd></div>
        <div><dt>Total XP</dt><dd>{stats.total_xp}</dd></div>
      </dl>

      <section className="pg-split">
        <h2>Course progress</h2>
        <div className="pg-modules">
          {moduleProgress.map((mod) => (
            <div key={mod.id} className="pg-module">
              <p>
                Module {mod.id}: {mod.title}
                <span>{mod.completed}/{mod.total} lessons</span>
              </p>
              <div aria-hidden="true">
                {mod.lessons.map((l, i) => <i key={l.id} className={i < mod.completed ? "is-done" : undefined} />)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="pg-split">
        <div>
          <h2>Active days</h2>
          <p>Last 12 months</p>
        </div>
        <ActivityHeatmap completedLessons={completedLessons} lastActivityDate={stats.last_activity_date ?? null} />
      </section>
    </PageShell>
  );
};

function getDateKey(date: Date) {
  return date.toISOString().split("T")[0];
}

const formatDay = (date: Date) =>
  date.toLocaleDateString("default", { month: "short", day: "numeric", timeZone: "UTC" });

/* A year of days, one column per week, Monday first. */
function ActivityHeatmap({ completedLessons, lastActivityDate }: { completedLessons: ProgressEntry[]; lastActivityDate: string | null }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // On narrow screens the year overflows, so start at the recent end.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
  }, []);

  const { days, months, maxCount, activeCount } = useMemo(() => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // 52 full weeks plus this one so far, so every column starts on a Monday.
    const dayOfWeek = (today.getUTCDay() + 6) % 7;
    const daysToShow = 52 * 7 + dayOfWeek + 1;

    const counts = new Map<string, number>();
    const add = (date: Date) => counts.set(getDateKey(date), (counts.get(getDateKey(date)) || 0) + 1);
    for (const lesson of completedLessons) {
      if (lesson.completed_at) add(new Date(lesson.completed_at));
    }
    if (lastActivityDate) {
      const [year, month, day] = lastActivityDate.split("-").map(Number);
      if (year && month && day) add(new Date(Date.UTC(year, month - 1, day)));
    }

    const days = Array.from({ length: daysToShow }, (_, i) => {
      const date = new Date(today);
      date.setUTCDate(today.getUTCDate() - (daysToShow - 1 - i));
      return { date, count: counts.get(getDateKey(date)) || 0 };
    });

    // Label a month above the first full week that starts in it.
    const months = days
      .map((day, i) => ({ ...day, week: i / 7 }))
      .filter(({ date, week }) => Number.isInteger(week) && week < 51 && date.getUTCDate() <= 7)
      .map(({ date, week }) => ({ week, label: date.toLocaleString("default", { month: "short", timeZone: "UTC" }) }));

    return {
      days,
      months,
      maxCount: Math.max(1, ...days.map((d) => d.count)),
      activeCount: days.filter((d) => d.count > 0).length,
    };
  }, [completedLessons, lastActivityDate]);

  const level = (count: number) => (count === 0 ? 0 : Math.max(1, Math.ceil((count / maxCount) * 4)));

  return (
    <div className="pg-heat" ref={scrollRef} tabIndex={0} role="group" aria-label={`Active on ${activeCount} ${activeCount === 1 ? "day" : "days"} in the last 12 months`}>
      <div className="pg-heat-grid" aria-hidden="true">
        {["Mon", "Wed", "Fri"].map((label, i) => (
          <span key={label} style={{ gridColumn: "1 / span 3", gridRow: 2 + i * 2 }}>{label}</span>
        ))}
        {months.map(({ week, label }) => (
          <span key={week} style={{ gridColumn: `${week + 4} / span 3`, gridRow: 1 }}>{label}</span>
        ))}
        {days.map(({ date, count }, i) => (
          <i
            key={getDateKey(date)}
            data-level={level(count)}
            title={`${formatDay(date)}: ${count > 0 ? "active" : "not active"}`}
            style={{ gridColumn: Math.floor(i / 7) + 4, gridRow: (i % 7) + 2 }}
          />
        ))}
      </div>
      <div className="pg-heat-key" aria-hidden="true">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((l) => <i key={l} data-level={l} />)}
        <span>More</span>
      </div>
    </div>
  );
}

export default Account;
