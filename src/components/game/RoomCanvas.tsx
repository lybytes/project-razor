import { useCallback, useEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { ROOM_H, ROOM_W, drawMarker, drawPerson, drawProp, drawRoom, loadArt, type Dir } from "@/game/pixelArt";
import type { SceneDef, Target } from "@/game/types";
import { cn } from "@/lib/utils";

/** A clue's id, or THEM for the person you're about to argue with. */
export type TargetId = string;
export const THEM: TargetId = "them";

const SCALE = 4;
const SPEED = 52; // room pixels per second
const REACH = 16;
const DOOR = { x: 144, y: 58 };

const targetsOf = ({ clues, stage }: SceneDef): Record<TargetId, Target> => ({
  ...Object.fromEntries(clues.map((c) => [c.id, c])),
  [THEM]: {
    hit: [stage.them.x - 12, stage.them.y - 28, 24, 32],
    marker: [stage.them.x, stage.them.y - 35],
    stand: stage.you,
  },
});

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], w: [0, -1],
  ArrowDown: [0, 1], s: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0],
};

interface RoomCanvasProps {
  scene: SceneDef;
  /** Things you can walk up to right now. */
  targets: TargetId[];
  /** They walk in through the door when this turns true. */
  theyreIn: boolean;
  /** Zooms in on the two of you and stops movement. */
  talking: boolean;
  /** Set from the buttons under the room; a new nonce starts a new walk. */
  request: { id: TargetId; nonce: number } | null;
  onReach: (id: TargetId) => void;
  onArrived: () => void;
}

export const RoomCanvas = (props: RoomCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  live.current = props;
  const { scene, request, theyreIn } = props;
  const spots = useMemo(() => targetsOf(scene), [scene]);

  const world = useRef({
    you: { ...scene.stage.start, dir: "down" as Dir, walk: 0 },
    them: { ...DOOR, dir: "down" as Dir, walk: 0, arrived: false },
    goal: null as { x: number; y: number; then?: TargetId } | null,
    keys: new Set<string>(),
    zoom: 0,
  });

  const walkTo = useCallback((id: TargetId) => {
    world.current.goal = { ...spots[id].stand, then: id };
  }, [spots]);

  useEffect(() => {
    if (request) walkTo(request.id);
  }, [request, walkTo]);

  // Step out of the doorway so they don't walk through you.
  useEffect(() => {
    if (theyreIn) world.current.goal = { ...scene.stage.you };
  }, [theyreIn, scene]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const w = world.current;
    const art = loadArt(scene.art);
    let raf = 0;
    let last = performance.now();

    const dirOf = (dx: number, dy: number): Dir =>
      Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";

    const blocked = (x: number, y: number) =>
      x < 9 || x > 151 || y < 60 || y > 116 || scene.stage.blocked.some(([bx, by, bw, bh]) => x > bx && x < bx + bw && y > by && y < by + bh) ||
      (live.current.theyreIn && Math.abs(x - w.them.x) < 13 && Math.abs(y - w.them.y) < 7);

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const { theyreIn, talking, targets, onReach, onArrived } = live.current;
      const { you, them } = w;

      // You
      let dx = 0;
      let dy = 0;
      if (!talking) {
        w.keys.forEach((k) => {
          dx += KEYS[k][0];
          dy += KEYS[k][1];
        });
        if (dx || dy) w.goal = null;
        else if (w.goal) {
          dx = w.goal.x - you.x;
          dy = w.goal.y - you.y;
        }
      }
      const dist = Math.hypot(dx, dy);
      if (w.goal && dist < 1.5) {
        const then = w.goal.then;
        w.goal = null;
        you.walk = 0;
        if (then) {
          you.dir = then === THEM ? "right" : "up";
          if (targets.includes(then)) onReach(then);
        }
      } else if (dist > 0) {
        const step = w.goal ? Math.min(SPEED * dt, dist) : SPEED * dt;
        const nx = you.x + (dx / dist) * step;
        const ny = you.y + (dy / dist) * step;
        const okX = !blocked(nx, you.y);
        const okY = !blocked(okX ? nx : you.x, ny);
        const movedX = okX && Math.abs(nx - you.x) > 0.01;
        const movedY = okY && Math.abs(ny - you.y) > 0.01;
        if (okX) you.x = nx;
        if (okY) you.y = ny;
        you.dir = dirOf(dx, dy);
        you.walk = movedX || movedY ? you.walk + dt : 0;
        // Walking into them still counts as reaching them.
        if (!movedX && !movedY && w.goal) {
          const then = w.goal.then;
          w.goal = null;
          if (then && targets.includes(then)) onReach(then);
        }
      } else you.walk = 0;

      // Them
      if (theyreIn && !them.arrived) {
        const sx = scene.stage.them.x - them.x;
        const sy = scene.stage.them.y - them.y;
        const sd = Math.hypot(sx, sy);
        if (reduced || talking || sd < 1.5) {
          Object.assign(them, scene.stage.them, { dir: "left", walk: 0, arrived: true });
          // They may have stopped where you were standing.
          if (Math.abs(you.x - them.x) < 13 && Math.abs(you.y - them.y) < 7) Object.assign(you, scene.stage.you);
          onArrived();
        } else {
          them.x += (sx / sd) * SPEED * dt;
          them.y += (sy / sd) * SPEED * dt;
          them.dir = dirOf(sx, sy);
          them.walk += dt;
        }
      }
      if (talking) {
        Object.assign(you, scene.stage.you, { dir: "right", walk: 0 });
        w.goal = null;
      }

      // Draw
      const targetZoom = talking ? 1 : 0;
      w.zoom = reduced ? targetZoom : w.zoom + (targetZoom - w.zoom) * Math.min(1, dt * 5);
      const z = 1 + w.zoom * 0.9;
      const viewW = ROOM_W / z;
      const viewH = ROOM_H / z;
      const camX = (85 - viewW / 2) * w.zoom;
      const camY = (74 - viewH / 2) * w.zoom;
      ctx.setTransform(SCALE * z, 0, 0, SCALE * z, -camX * SCALE * z, -camY * SCALE * z);
      ctx.imageSmoothingEnabled = false;
      drawRoom(ctx, art.room, theyreIn && !them.arrived);

      const layers = art.props.map((p) => ({ y: p.y, draw: () => drawProp(ctx, p) }));
      layers.push({ y: you.y, draw: () => drawPerson(ctx, art.you, you.x, you.y, you.dir, you.walk) });
      if (theyreIn) layers.push({ y: them.y, draw: () => drawPerson(ctx, art.them, them.x, them.y, them.dir, them.walk) });
      layers.sort((a, b) => a.y - b.y).forEach((l) => l.draw());

      if (!talking) {
        const bounce = reduced ? 0 : Math.round(Math.sin(now / 220));
        targets.forEach((id) => drawMarker(ctx, spots[id].marker[0], spots[id].marker[1] + bounce + 1));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scene, spots]);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (props.talking) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * ROOM_W;
    const y = ((e.clientY - box.top) / box.height) * ROOM_H;
    const hit = props.targets.find((id) => {
      const [hx, hy, hw, hh] = spots[id].hit;
      return x >= hx - 2 && x <= hx + hw + 2 && y >= hy - 2 && y <= hy + hh + 2;
    });
    if (hit) walkTo(hit);
    else world.current.goal = { x: Math.min(150, Math.max(10, x)), y: Math.min(115, Math.max(61, y)) };
  };

  const keyName = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);

  const onKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (props.talking || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = keyName(e);
    if (KEYS[key]) {
      e.preventDefault();
      world.current.keys.add(key);
    } else if (key === "Enter" || key === " ") {
      e.preventDefault();
      const { you } = world.current;
      const near = props.targets
        .map((id) => ({ id, d: Math.hypot(spots[id].stand.x - you.x, spots[id].stand.y - you.y) }))
        .sort((a, b) => a.d - b.d)[0];
      // They can be approached from any side.
      const reach = near?.id === THEM ? REACH * 3 : REACH;
      if (near && near.d <= reach) walkTo(near.id);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={ROOM_W * SCALE}
      height={ROOM_H * SCALE}
      tabIndex={props.talking ? -1 : 0}
      role="img"
      aria-label={
        props.talking
          ? scene.copy.talkAlt
          : `${scene.copy.roomAlt}. Walk with the arrow keys and press Enter to look at things, or use the buttons below.`
      }
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onKeyUp={(e) => world.current.keys.delete(keyName(e))}
      onBlur={() => world.current.keys.clear()}
      className={cn(
        "block w-full object-cover touch-manipulation",
        // Letterboxed while talking, so the meters and the dialogue fit on one screen.
        props.talking ? "aspect-[5/2]" : "aspect-[4/3] cursor-pointer",
      )}
    />
  );
};
