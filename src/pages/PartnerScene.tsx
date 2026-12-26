import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Heart, MessageSquare, X } from "lucide-react";
import { Navigation } from "@/components/Navigation";
import { RoomCanvas, type TargetId } from "@/components/game/RoomCanvas";
import { drawPortrait } from "@/game/pixelArt";
import {
  CLUES, CLUE_IDS, REPLY_EFFECTS, REPLY_LABELS, START_METER, VERDICT_CHOICES, getEnding, rounds,
  type ClueId, type Mood, type Reply,
} from "@/game/partnerScene";
import type { Verdict } from "@/data/courseData";
import { cn } from "@/lib/utils";
import "@/components/game/game.css";

type Phase = "look" | "sam-home" | "talk" | "end";
interface Turn {
  verdict: Verdict;
  reply: Reply;
}

const clamp = (n: number) => Math.min(100, Math.max(0, n));

const Portrait = ({ mood }: { mood: Mood }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawPortrait(ctx, mood);
  }, [mood]);
  return (
    <canvas ref={ref} width={32} height={32} role="img" aria-label={`Sam looks ${mood}`}
      className="w-16 h-16 sm:w-24 sm:h-24 shrink-0 pixel-panel" style={{ imageRendering: "pixelated" }} />
  );
};

const Meter = ({ label, value, icon: Icon, colour }: { label: string; value: number; icon: React.ElementType; colour: string }) => (
  <div className="flex-1 min-w-0">
    <div className="flex items-center gap-1.5 mb-1 font-pixel text-sm">
      <Icon className="w-4 h-4 shrink-0" aria-hidden />
      <span>{label}</span>
    </div>
    <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}
      className="grid grid-cols-10 gap-0.5 bg-background p-1">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={cn("h-2.5 transition-colors duration-300", value >= (i + 1) * 10 - 5 ? colour : "bg-muted")} />
      ))}
    </div>
  </div>
);

const GameButton = ({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" {...props}
    className={cn(
      "pixel-panel min-h-11 px-4 py-2.5 text-left text-base bg-secondary text-foreground transition-colors hover:bg-primary/25 focus-visible:outline-none focus-visible:bg-primary/40 disabled:pointer-events-none disabled:opacity-60",
      className,
    )} />
);

const PRIMARY = "bg-primary text-primary-foreground text-center font-pixel text-lg hover:bg-primary/85 focus-visible:bg-primary/70";

const PartnerScene = () => {
  const [playKey, setPlayKey] = useState(0);
  return (
    // No PageShell: its animated background halves the frame rate of the room.
    <div className="min-h-screen bg-background flex flex-col">
      <Navigation />
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-4 sm:py-8">
        <Scene key={playKey} onRestart={() => setPlayKey((k) => k + 1)} />
      </main>
    </div>
  );
};

const Scene = ({ onRestart }: { onRestart: () => void }) => {
  const [phase, setPhase] = useState<Phase>("look");
  const [found, setFound] = useState<ClueId[]>([]);
  const [reading, setReading] = useState<ClueId | null>(null);
  const [samReady, setSamReady] = useState(false);
  const [request, setRequest] = useState<{ id: TargetId; nonce: number } | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);

  // After the first tap, keep keyboard and screen-reader focus on the new panel.
  const panelRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const step = `${phase}-${turns.length}-${verdict}-${replying}-${reply?.kind}`;
  useEffect(() => {
    if (phase === "look" || phase === "sam-home") return;
    if (!started.current) {
      started.current = true;
      window.scrollTo({ top: 0 });
    }
    panelRef.current?.focus({ preventScroll: true });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panelRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [step, phase]);

  const played = reply && verdict ? [...turns, { verdict, reply }] : turns;
  const meters = played.reduce(
    (m, t) => {
      const e = t.reply.effect ?? REPLY_EFFECTS[t.reply.kind];
      return { point: clamp(m.point + e.point), bond: clamp(m.bond + e.bond) };
    },
    { point: START_METER, bond: START_METER },
  );

  const reach = (id: TargetId) => {
    if (id === "sam") {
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
    phase === "look" ? CLUE_IDS.filter((id) => !found.includes(id)) : phase === "sam-home" && samReady ? ["sam"] : [];
  const walk = (id: TargetId) => setRequest((r) => ({ id, nonce: (r?.nonce ?? 0) + 1 }));

  const round = rounds[Math.min(turns.length, rounds.length - 1)];
  const talking = phase === "talk" || phase === "end";
  const allFound = found.length === CLUE_IDS.length;

  return (
    <>
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <h1 className="font-pixel text-2xl sm:text-3xl">The Partner</h1>
        {phase === "talk" && (
          <p className="font-pixel text-muted-foreground">Round {turns.length + 1} of {rounds.length}</p>
        )}
      </div>

      {talking && (
        <div className="pixel-panel bg-card p-3 mb-3 flex gap-4">
          <Meter label="Your point" value={meters.point} icon={MessageSquare} colour="bg-primary" />
          <Meter label="You and Sam" value={meters.bond} icon={Heart} colour="bg-success" />
        </div>
      )}

      {phase !== "end" && (
        <div className={cn("pixel-panel bg-card p-1.5 mb-3", phase === "talk" && "hidden sm:block")}>
          <RoomCanvas targets={targets} samHome={phase !== "look"} talking={talking} request={request}
            onReach={reach} onSamArrived={() => setSamReady(true)} />
        </div>
      )}

      {phase === "look" && (
        <div className="pixel-panel bg-card p-4 sm:p-5">
          <div aria-live="polite" className="min-h-[4.5rem]">
            {reading ? (
              <>
                <p className="font-pixel text-lg text-primary">{CLUES[reading].label}</p>
                <p className="leading-relaxed">{CLUES[reading].text}</p>
              </>
            ) : (
              <p className="leading-relaxed">
                It's nine. Sam said they'd be home at seven. Have a look round while you wait: tap something, or walk with the arrow keys.
              </p>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3">
            {CLUE_IDS.map((id) => (
              <GameButton key={id} onClick={() => walk(id)} disabled={found.includes(id)} className="px-2 text-center font-pixel">
                {CLUES[id].label}{found.includes(id) && <Check className="inline w-4 h-4 ml-1 text-success" aria-label="seen" />}
              </GameButton>
            ))}
          </div>
          <GameButton onClick={() => setPhase("sam-home")} className={cn("w-full mt-2", allFound ? PRIMARY : "text-center text-muted-foreground")}>
            {allFound ? "There's a key in the door" : "Skip to Sam getting home"}
          </GameButton>
        </div>
      )}

      {phase === "sam-home" && (
        <div className="pixel-panel bg-card p-4 sm:p-5">
          <p aria-live="polite" className="leading-relaxed mb-3">
            {samReady ? "Sam's home. No text, no sorry." : "The door opens."}
          </p>
          <GameButton onClick={() => walk("sam")} disabled={!samReady} className={cn("w-full", PRIMARY)}>Talk to Sam</GameButton>
        </div>
      )}

      {phase === "talk" && (
        <div ref={panelRef} tabIndex={-1} className="pixel-panel bg-card p-4 sm:p-5 outline-none scroll-mt-20">
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">{round.context}</p>

          {round.youSay && !reply && (
            <p className="mb-3 pl-3 border-l-4 border-primary"><span className="font-pixel text-primary">You: </span>{round.youSay}</p>
          )}
          {reply && (
            <p className="mb-3 pl-3 border-l-4 border-primary"><span className="font-pixel text-primary">You: </span>{reply.text}</p>
          )}

          <div className="flex gap-3 sm:gap-4 items-center mb-4">
            <Portrait mood={reply ? reply.mood : round.mood} />
            <div className="min-w-0">
              <p className="font-pixel text-success">Sam</p>
              <p className="text-lg sm:text-xl font-medium leading-snug">{reply ? reply.samSays : round.samSays}</p>
            </div>
          </div>

          {!verdict && (
            <>
              <p className="font-pixel text-lg mb-2">How do you read that?</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {VERDICT_CHOICES.map((v) => (
                  <GameButton key={v.value} onClick={() => setVerdict(v.value)}>
                    <span className="block font-pixel text-lg">{v.label}</span>
                    <span className="block text-sm text-muted-foreground">{v.hint}</span>
                  </GameButton>
                ))}
              </div>
            </>
          )}

          {verdict && !replying && (
            <>
              <Result good={verdict === round.verdict}
                title={verdict === round.verdict ? "Good read" : `Not quite. It's ${{ dodge: "a dodge", check: "one to check", fair: "fair" }[round.verdict]}.`}>
                {round.verdictWhy}
              </Result>
              <GameButton onClick={() => setReplying(true)} className={cn("w-full", PRIMARY)}>Choose your reply</GameButton>
            </>
          )}

          {replying && !reply && (
            <>
              <p className="font-pixel text-lg mb-2">What do you say?</p>
              <div className="grid gap-2">
                {round.replies.map((r) => (
                  <GameButton key={r.kind} onClick={() => setReply(r)}>{r.text}</GameButton>
                ))}
              </div>
            </>
          )}

          {reply && (
            <>
              <Result good={reply.kind === "point"} title={REPLY_LABELS[reply.kind]}>{reply.why}</Result>
              <GameButton onClick={next} className={cn("w-full", PRIMARY)}>
                {turns.length + 1 === rounds.length ? "See how it went" : "Next"}
              </GameButton>
            </>
          )}
        </div>
      )}

      {phase === "end" && (
        <div ref={panelRef} tabIndex={-1} className="outline-none scroll-mt-20">
          <EndPanel point={meters.point} bond={meters.bond} turns={turns} onRestart={onRestart} />
        </div>
      )}
    </>
  );
};

const Result = ({ good, title, children }: { good: boolean; title: string; children: React.ReactNode }) => (
  <div className={cn("p-3 mb-3 border-l-4", good ? "border-success bg-success/10" : "border-warning bg-warning/10")}>
    <p className={cn("font-pixel text-lg", good ? "text-success" : "text-warning")}>{title}</p>
    <p className="leading-relaxed">{children}</p>
  </div>
);

const EndPanel = ({ point, bond, turns, onRestart }: { point: number; bond: number; turns: Turn[]; onRestart: () => void }) => {
  const ending = getEnding(point, bond);
  const reads = turns.filter((t, i) => t.verdict === rounds[i].verdict).length;
  return (
    <>
      <div className="pixel-panel bg-card p-4 sm:p-6 mb-3">
        <div className="flex gap-4 items-center mb-4">
          <Portrait mood={ending.mood} />
          <div>
            <h2 className="font-pixel text-2xl leading-tight mb-1">{ending.title}</h2>
            <p className="leading-relaxed">{ending.text}</p>
          </div>
        </div>
        <GameButton onClick={onRestart} className={cn("w-full", PRIMARY)}>Play it again</GameButton>
      </div>

      <div className="pixel-panel bg-card p-4 sm:p-6">
        <h2 className="font-pixel text-xl mb-1">What Sam was doing</h2>
        <p className="text-muted-foreground mb-3">You read {reads} of {rounds.length} right.</p>
        <ul className="divide-y divide-border">
          {rounds.map((r, i) => {
            const right = turns[i].verdict === r.verdict;
            return (
              <li key={r.id} className="py-3">
                <p className="flex gap-2 items-start">
                  {right ? <Check className="w-5 h-5 mt-0.5 shrink-0 text-success" aria-label="Read right" /> : <X className="w-5 h-5 mt-0.5 shrink-0 text-warning" aria-label="Misread" />}
                  <span>"{r.samSays}"</span>
                </p>
                <div className="pl-7 flex flex-wrap items-center gap-x-4 text-sm">
                  <Link to={r.href} className="inline-flex items-center min-h-11 text-primary underline underline-offset-4">{r.tactic}</Link>
                  <span className="text-muted-foreground">Your reply: {REPLY_LABELS[turns[i].reply.kind].toLowerCase()}</span>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-muted-foreground mt-2">Illustrative scenario. Sam's made up.</p>
      </div>
    </>
  );
};

export default PartnerScene;
