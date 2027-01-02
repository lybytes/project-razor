import type { SceneDef } from "./types";

/* Art generated with PixelLab. The game runs on a 160x120 grid and the art is
   drawn at two art pixels per grid unit. */

export const ROOM_W = 160;
export const ROOM_H = 120;

export type Dir = "down" | "up" | "left" | "right";
type Ctx = CanvasRenderingContext2D;

const FRAME = 68; // art pixels, square
const FEET = 57; // art pixels from the top of a frame to the soles
const WALK_FRAMES = 8; // after frame 0, which is standing still

const load = (src: string) => {
  const img = new Image();
  img.src = src;
  return img;
};

/** One row per direction in the sheet. Directions without a row mirror another. */
export interface Sprite {
  img: HTMLImageElement;
  rows: Record<Dir, { row: number; mirror?: boolean }>;
}

export const loadArt = (art: SceneDef["art"]) => {
  Object.values(art.portraits).forEach(load); // so moods don't flash in mid-argument
  return {
    room: load(art.room),
    // Sheet rows: down, right, up.
    you: {
      img: load(art.you),
      rows: { down: { row: 0 }, right: { row: 1 }, left: { row: 1, mirror: true }, up: { row: 2 } },
    } as Sprite,
    // Sheet rows: down, left. They only walk in from the door, so there's no back view.
    them: {
      img: load(art.them),
      rows: { down: { row: 0 }, left: { row: 1 }, right: { row: 1, mirror: true }, up: { row: 0 } },
    } as Sprite,
    props: (art.props ?? []).map((p) => ({ ...p, img: load(p.src) })),
  };
};

export type Art = ReturnType<typeof loadArt>;

const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

export const drawRoom = (c: Ctx, img: HTMLImageElement, doorOpen: boolean) => {
  c.fillStyle = "#1a1b1e";
  c.fillRect(0, 0, ROOM_W, ROOM_H);
  if (ready(img)) c.drawImage(img, 0, 0, ROOM_W, ROOM_H);
  if (doorOpen) {
    c.fillStyle = "#0d0a17";
    c.fillRect(135, 11, 18, 35);
  }
};

/** x, y is the point between the feet. walk is seconds spent walking, 0 when still. */
export const drawPerson = (c: Ctx, sprite: Sprite, x: number, y: number, dir: Dir, walk: number) => {
  c.fillStyle = "rgba(15,8,25,0.35)";
  c.fillRect(Math.round(x) - 6, Math.round(y) - 1, 12, 2);
  if (!ready(sprite.img)) return;
  const { row, mirror } = sprite.rows[dir];
  const frame = walk ? 1 + (Math.floor(walk * 11) % WALK_FRAMES) : 0;
  const size = FRAME / 2;
  c.save();
  // Snap to art pixels so the sprite doesn't shimmer against the floor.
  c.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2 - FEET / 2);
  if (mirror) c.scale(-1, 1);
  c.drawImage(sprite.img, frame * FRAME, row * FRAME, FRAME, FRAME, -size / 2, 0, size, size);
  c.restore();
};

export const drawProp = (c: Ctx, { img, x, y, w, h, mirror }: Art["props"][number]) => {
  if (!ready(img)) return;
  c.save();
  c.translate(x, y - h);
  if (mirror) c.scale(-1, 1);
  c.drawImage(img, -w / 2, 0, w, h);
  c.restore();
};

export const drawMarker = (c: Ctx, x: number, y: number) => {
  c.fillStyle = "#1a1426";
  c.fillRect(x - 2, y - 1, 5, 9);
  c.fillStyle = "#ffd75e";
  c.fillRect(x - 1, y, 3, 4);
  c.fillRect(x - 1, y + 5, 3, 2);
};
