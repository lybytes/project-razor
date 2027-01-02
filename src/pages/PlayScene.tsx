import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Check, Heart, MessageSquare, X } from "lucide-react";
import { Footer } from "@/components/Footer";
import { RoomCanvas, THEM, type TargetId } from "@/components/game/RoomCanvas";
import { SiteHeader } from "@/components/razor/SiteHeader";
import type { Verdict } from "@/data/courseData";
import { SCENES } from "@/game/scenes";
import { REPLY_LABELS, START_METER, VERDICT_CHOICES, getEnding, type Effect, type Mood, type Reply, type SceneDef } from "@/game/types";
import "@/components/razor/page.css";
import "@/components/game/game.css";

type Phase = "look" | "arrive" | "talk" | "end";
interface Turn {
  verdict: Verdict;
  reply: Reply;
}

const clamp = (n: number) => Math.min(100, Math.max(0, n));
const VERDICT_WORDS: Record<Verdict, string> = { dodge: "a dodge", check: "one to check", fair: "fair" };
const replyLabel = (reply: Reply) => reply.label ?? REPLY_LABELS[reply.kind];

/* /play lists the scenes, /play/:sceneId plays one. */
const PlayScene = () => {
  const { sceneId } = useParams();
  const [attempt, setAttempt] = useState(0);
  const scene = SCENES.find((s) => s.id === sceneId);
  if (sceneId && !scene) return <Navigate to="/play" replace />;
  return (
    <div className="rz pg gm">
      <SiteHeader showStart={false} />
      <main className="gm-main">
        {scene ? <Scene key={`${scene.id}-${attempt}`} scene={scene} onRestart={() => setAttempt((n) => n + 1)} /> : <SceneList />}
      </main>
      <Footer />
    </div>
  );
};

const SceneList = () => (
  <>
    <div className="gm-top"><h1 className="gm-pixel">Pick a fight</h1></div>
    <p className="pg-soft">Each one's a short argument. Work out what they're doing, then choose what to say.</p>
    <div className="gm-scenes">
      {SCENES.map((s) => (
        <Link key={s.id} to={`/play/${s.id}`}>
          <img src={s.art.portraits.neutral} width={128} height={128} alt="" />
          <div>
            <h2 className="gm-pixel">{s.title}</h2>
            <p>{s.blurb}</p>
          </div>
        </Link>
      ))}
    </div>
  </>
);

const Portrait = ({ scene, mood }: { scene: SceneDef; mood: Mood }) => (
  <img src={scene.art.portraits[mood]} width={128} height={128} alt={`${scene.them} looks ${scene.moods[mood]}`} />
);

const Meter = ({ label, value, icon: Icon }: { label: string; value: number; icon: React.ElementType }) => (
  <div>
    <p className="gm-pixel"><Icon aria-hidden />{label}</p>
    <div className="gm-meter" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      {Array.from({ length: 10 }, (_, i) => <i key={i} className={value >= (i + 1) * 10 - 5 ? "is-on" : undefined} />)}
    </div>
  </div>
);

const Result = ({ good, title, children }: { good: boolean; title: string; children: React.ReactNode }) => (
  <div className={`gm-result ${good ? "is-right" : "is-wrong"}`}>
    <strong className={`gm-pixel ${good ? "is-right" : "is-wrong"}`}>{title}</strong>
    {children}
  </div>
);

const Scene = ({ scene, onRestart }: { scene: SceneDef; onRestart: () => void }) => {
  const { copy, rounds, clues } = scene;
  const [phase, setPhase] = useState<Phase>("look");
  const [found, setFound] = useState<string[]>([]);
  const [reading, setReading] = useState<string | null>(null);
  const [arrived, setArrived] = useState(false);
  const [request, setRequest] = useState<{ id: TargetId; nonce: number } | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);

  // Keep keyboard and screen-reader focus on the new panel, and bring it into view.
  const panelRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const replied = reply !== null;
  const step = `${turns.length}-${verdict}-${replying}-${reply?.kind}`;
  useEffect(() => {
    if (phase !== "talk" && phase !== "end") return;
    if (!started.current || phase === "end") {
      started.current = true;
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    panelRef.current?.focus({ preventScroll: true });
    if (phase === "end") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A reply moves the meters, so show them. Otherwise just keep the panel on screen.
    if (replied) window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    else panelRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [step, phase, replied]);

  const played = reply && verdict ? [...turns, { verdict, reply }] : turns;
  const meters = played.reduce<Effect>(
    (m, t) => {
      const e = t.reply.effect ?? scene.effects[t.reply.kind];
      return { point: clamp(m.point + e.point), bond: clamp(m.bond + e.bond) };
    },
    { point: START_METER, bond: START_METER },
  );

  const reach = (id: TargetId) => {
    if (id === THEM) {
      setPhase("talk");
      return;
    }
    setReading(id);
    setFound((f) => (f.includes(id) ? f : [...f, id]));
  };

  const next = () => {
    if (!verdict || !reply) return;
    const done = [...turns, { verdict, reply }];
    setTurns(done);
    setVerdict(null);
    setReplying(false);
    setReply(null);
    if (done.length === rounds.length) setPhase("end");
  };

  const targets: TargetId[] =
    phase === "look" ? clues.map((c) => c.id).filter((id) => !found.includes(id)) : phase === "arrive" && arrived ? [THEM] : [];
  const walk = (id: TargetId) => setRequest((r) => ({ id, nonce: (r?.nonce ?? 0) + 1 }));

  const round = rounds[Math.min(turns.length, rounds.length - 1)];
  const talking = phase === "talk" || phase === "end";
  const allFound = found.length === clues.length;
  const clue = clues.find((c) => c.id === reading);

  return (
    <>
      <div className="gm-top">
        <h1 className="gm-pixel">{scene.title}</h1>
        {phase === "talk" && <p className="gm-pixel">Round {turns.length + 1} of {rounds.length}</p>}
      </div>

      {talking && (
        <div className="gm-meters">
          <Meter label="Your point" value={meters.point} icon={MessageSquare} />
          <Meter label={scene.bondLabel} value={meters.bond} icon={Heart} />
        </div>
      )}

      {phase !== "end" && (
        <div className={`gm-room${talking ? " is-talking" : ""}`}>
          <RoomCanvas scene={scene} targets={targets} theyreIn={phase !== "look"} talking={talking} request={request}
            onReach={reach} onArrived={() => setArrived(true)} />
        </div>
      )}

      {phase === "look" && (
        <div className="gm-panel">
          <div className="gm-note" aria-live="polite">
            {clue ? <><strong className="gm-pixel">{clue.label}</strong>{clue.text}</> : copy.intro}
          </div>
          <div className="gm-clues">
            {clues.map(({ id, label }) => (
              <button key={id} type="button" className="rz-option" onClick={() => walk(id)} disabled={found.includes(id)}>
                {label}{found.includes(id) && <Check aria-label="seen" />}
              </button>
            ))}
          </div>
          <button type="button" className={`rz-btn ${allFound ? "rz-btn-solid" : "rz-btn-quiet"}`} onClick={() => setPhase("arrive")}>
            {allFound ? copy.ready : copy.skip}
          </button>
        </div>
      )}

      {phase === "arrive" && (
        <div className="gm-panel">
          <p aria-live="polite" className="gm-context">{arrived ? copy.arrived : copy.arriving}</p>
          <button type="button" className="rz-btn rz-btn-solid" onClick={() => walk(THEM)} disabled={!arrived}>{copy.talk}</button>
        </div>
      )}

      {phase === "talk" && (
        <div ref={panelRef} tabIndex={-1} className="gm-panel">
          <p className="gm-context">{round.context}</p>
          {(reply || round.youSay) && (
            <p className="gm-you"><b className="gm-pixel">You: </b>{reply ? reply.text : round.youSay}</p>
          )}
          <div className="gm-them">
            <Portrait scene={scene} mood={reply ? reply.mood : round.mood} />
            <div>
              <b className="gm-pixel">{scene.them}</b>
              <p>{reply ? reply.theySay : round.theySay}</p>
            </div>
          </div>

          {!verdict && (
            <>
              <p className="gm-ask">How do you read that?</p>
              <div className="gm-verdicts">
                {VERDICT_CHOICES.map((v) => (
                  <button key={v.value} type="button" className="rz-option" onClick={() => setVerdict(v.value)}>
                    {v.label}<small>{v.hint}</small>
                  </button>
                ))}
              </div>
            </>
          )}

          {verdict && !replying && (
            <>
              <Result good={verdict === round.verdict}
                title={verdict === round.verdict ? "Good read" : `Not quite. It's ${VERDICT_WORDS[round.verdict]}.`}>
                {round.verdictWhy}
              </Result>
              <button type="button" className="rz-btn rz-btn-solid" onClick={() => setReplying(true)}>Choose your reply</button>
            </>
          )}

          {replying && !reply && (
            <>
              <p className="gm-ask">What do you say?</p>
              <div className="rz-options">
                {round.replies.map((r) => (
                  <button key={r.kind} type="button" className="rz-option" onClick={() => setReply(r)}>{r.text}</button>
                ))}
              </div>
            </>
          )}

          {reply && (
            <>
              <Result good={reply.kind === "point"} title={replyLabel(reply)}>{reply.why}</Result>
              <button type="button" className="rz-btn rz-btn-solid" onClick={next}>
                {turns.length + 1 === rounds.length ? "See how it went" : "Next"}
              </button>
            </>
          )}
        </div>
      )}

      {phase === "end" && (
        <div ref={panelRef} tabIndex={-1} className="gm-panel">
          <EndPanel scene={scene} meters={meters} onRestart={onRestart} />
        </div>
      )}
      {phase === "end" && <Review scene={scene} turns={turns} />}
    </>
  );
};

const EndPanel = ({ scene, meters, onRestart }: { scene: SceneDef; meters: Effect; onRestart: () => void }) => {
  const ending = getEnding(scene, meters);
  const other = SCENES[(SCENES.indexOf(scene) + 1) % SCENES.length];
  return (
    <>
      <div className="gm-them">
        <Portrait scene={scene} mood={ending.mood} />
        <div>
          <h2 className="gm-pixel">{ending.title}</h2>
          <p>{ending.text}</p>
        </div>
      </div>
      <div className="gm-ending">
        <button type="button" className="rz-btn rz-btn-solid" onClick={onRestart}>Play it again</button>
        <Link className="rz-btn rz-btn-quiet" to={`/play/${other.id}`}>Next: {other.title}</Link>
      </div>
    </>
  );
};

const Review = ({ scene, turns }: { scene: SceneDef; turns: Turn[] }) => {
  const { rounds } = scene;
  const right = turns.filter((t, i) => t.verdict === rounds[i].verdict).length;
  return (
    <div className="gm-panel gm-review">
      <h2 className="gm-pixel">{scene.copy.review}</h2>
      <p>You read {right} of {rounds.length} right.</p>
      <ul>
        {rounds.map((r, i) => (
          <li key={r.id}>
            {turns[i].verdict === r.verdict ? <Check color="var(--right)" aria-label="Read right" /> : <X color="var(--wrong)" aria-label="Misread" />}
            <span>"{r.theySay}"</span>
            <div>
              <Link className="rz-textlink" to={r.href}>{r.tactic}</Link>
              <span>Your reply: {replyLabel(turns[i].reply).toLowerCase()}</span>
            </div>
          </li>
        ))}
      </ul>
      <p>Illustrative scenario. {scene.them} is made up.</p>
    </div>
  );
};

export default PlayScene;
