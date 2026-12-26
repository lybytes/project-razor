import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { ROOM_H, ROOM_W, SAM, YOU, drawMarker, drawPerson, drawRoom, type Dir } from "@/game/pixelArt";
import type { ClueId } from "@/game/partnerScene";
import { cn } from "@/lib/utils";

export type TargetId = ClueId | "sam";

const SCALE = 4;
const SPEED = 52; // room pixels per second
const REACH = 16;
const DOOR = { x: 144, y: 58 };
const SAM_SPOT = { x: 96, y: 88 };

/** Where the thing is (hit box and marker), and where you stand to use it. */
const TARGETS: Record<TargetId, { hit: [number, number, number, number]; marker: [number, number]; stand: { x: number; y: number } }> = {
  calendar: { hit: [62, 6, 20, 28], marker: [73, 1], stand: { x: 73, y: 62 } },
  bill: { hit: [84, 24, 18, 32], marker: [94, 22], stand: { x: 94, y: 64 } },
  phone: { hit: [112, 24, 16, 32], marker: [120, 22], stand: { x: 120, y: 64 } },
  sam: { hit: [84, 60, 24, 32], marker: [96, 53], stand: { x: 74, y: 88 } },
};

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], w: [0, -1],
  ArrowDown: [0, 1], s: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0],
};

interface RoomCanvasProps {
  /** Things you can walk up to right now. */
  targets: TargetId[];
  /** Sam walks in through the door when this turns true. */
  samHome: boolean;
  /** Zooms in on the two of you and stops movement. */
  talking: boolean;
  /** Set from the buttons under the room; a new nonce starts a new walk. */
  request: { id: TargetId; nonce: number } | null;
  onReach: (id: TargetId) => void;
  onSamArrived: () => void;
}

export const RoomCanvas = (props: RoomCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  live.current = props;

  const world = useRef({
    you: { x: 36, y: 72, dir: "down" as Dir, walk: 0 },
    sam: { ...DOOR, dir: "down" as Dir, walk: 0, arrived: false },
    goal: null as { x: number; y: number; then?: TargetId } | null,
    keys: new Set<string>(),
    zoom: 0,
  });

  const walkTo = (id: TargetId) => {
    world.current.goal = { ...TARGETS[id].stand, then: id };
  };

  const { request } = props;
  useEffect(() => {
    if (request) walkTo(request.id);
  }, [request]);

  // Step out of the doorway so Sam doesn't walk through you.
  const { samHome } = props;
  useEffect(() => {
    if (samHome) world.current.goal = { ...TARGETS.sam.stand };
  }, [samHome]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const w = world.current;
    let raf = 0;
    let last = performance.now();

    const dirOf = (dx: number, dy: number): Dir =>
      Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";

    const blocked = (x: number, y: number) =>
      x < 9 || x > 151 || y < 60 || y > 116 || (x < 22 && y > 100) ||
      (live.current.samHome && Math.abs(x - w.sam.x) < 13 && Math.abs(y - w.sam.y) < 7);

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const { samHome, talking, targets, onReach, onSamArrived } = live.current;
      const { you, sam } = w;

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
          you.dir = then === "sam" ? "right" : "up";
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
        // Walking into Sam still counts as reaching them.
        if (!movedX && !movedY && w.goal) {
          const then = w.goal.then;
          w.goal = null;
          if (then && targets.includes(then)) onReach(then);
        }
      } else you.walk = 0;

      // Sam
      if (samHome && !sam.arrived) {
        const sx = SAM_SPOT.x - sam.x;
        const sy = SAM_SPOT.y - sam.y;
        const sd = Math.hypot(sx, sy);
        if (reduced || talking || sd < 1.5) {
          Object.assign(sam, SAM_SPOT, { dir: "left", walk: 0, arrived: true });
          // Sam may have stopped where you were standing.
          if (Math.abs(you.x - sam.x) < 13 && Math.abs(you.y - sam.y) < 7) Object.assign(you, TARGETS.sam.stand);
          onSamArrived();
        } else {
          sam.x += (sx / sd) * SPEED * dt;
          sam.y += (sy / sd) * SPEED * dt;
          sam.dir = dirOf(sx, sy);
          sam.walk += dt;
        }
      }
      if (talking) {
        Object.assign(you, TARGETS.sam.stand, { dir: "right", walk: 0 });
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
      drawRoom(ctx, samHome && !sam.arrived);

      const frame = (walk: number) => (walk ? 1 + (Math.floor(walk * 7) % 2) : 0);
      const people = [{ look: YOU, p: you as { x: number; y: number; dir: Dir; walk: number } }];
      if (samHome) people.push({ look: SAM, p: sam });
      people.sort((a, b) => a.p.y - b.p.y).forEach(({ look, p }) => drawPerson(ctx, look, p.x, p.y, p.dir, frame(p.walk)));

      if (!talking) {
        const bounce = reduced ? 0 : Math.round(Math.sin(now / 220));
        targets.forEach((id) => drawMarker(ctx, TARGETS[id].marker[0], TARGETS[id].marker[1] + bounce + 1));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (props.talking) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * ROOM_W;
    const y = ((e.clientY - box.top) / box.height) * ROOM_H;
    const hit = props.targets.find((id) => {
      const [hx, hy, hw, hh] = TARGETS[id].hit;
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
        .map((id) => ({ id, d: Math.hypot(TARGETS[id].stand.x - you.x, TARGETS[id].stand.y - you.y) }))
        .sort((a, b) => a.d - b.d)[0];
      // Sam can be approached from any side.
      const reach = near?.id === "sam" ? REACH * 3 : REACH;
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
          ? "You and Sam, face to face in your flat"
          : "Your flat at night. Walk with the arrow keys and press Enter to look at things, or use the buttons below."
      }
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onKeyUp={(e) => world.current.keys.delete(keyName(e))}
      onBlur={() => world.current.keys.clear()}
      className={cn(
        "block w-full object-cover touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary",
        // Letterboxed while talking, so the meters and the dialogue fit on one screen.
        props.talking ? "aspect-[5/2]" : "aspect-[4/3] cursor-pointer",
      )}
    />
  );
};
