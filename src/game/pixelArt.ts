import type { Mood } from "./partnerScene";

/* Placeholder art, drawn in code on a 160x120 grid. Swap drawRoom / drawPerson /
   drawPortrait for sprite sheets once the PixelLab designs are picked. */

export const ROOM_W = 160;
export const ROOM_H = 120;

export type Dir = "down" | "up" | "left" | "right";
type Ctx = CanvasRenderingContext2D;

const rect = (c: Ctx, colour: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = colour;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};

const OUTLINE = "#1a1426";

export interface Look {
  skin: string;
  shade: string;
  hair: string;
  hairLight: string;
  top: string;
  topDark: string;
  legs: string;
}

export const YOU: Look = { skin: "#c98d66", shade: "#a86f4e", hair: "#2b1d2e", hairLight: "#4a3350", top: "#8b5cf6", topDark: "#6d3fd4", legs: "#33415c" };
export const SAM: Look = { skin: "#f0bd94", shade: "#d3966e", hair: "#b5532c", hairLight: "#db7a43", top: "#2f9e8f", topDark: "#1f776c", legs: "#4a3b52" };

export const drawRoom = (c: Ctx, doorOpen: boolean) => {
  // Wall
  rect(c, "#3b3157", 0, 0, ROOM_W, 46);
  for (let x = 4; x < ROOM_W; x += 12) rect(c, "#41375f", x, 0, 5, 42);
  rect(c, "#241c38", 0, 42, ROOM_W, 4);
  rect(c, "#5a4a7d", 0, 42, ROOM_W, 1);

  // Floorboards
  rect(c, "#7a5240", 0, 46, ROOM_W, ROOM_H - 46);
  for (let y = 46, row = 0; y < ROOM_H; y += 8, row++) {
    rect(c, "#664233", 0, y + 7, ROOM_W, 1);
    for (let x = row % 2 ? 14 : 34; x < ROOM_W; x += 40) rect(c, "#664233", x, y, 1, 7);
  }
  rect(c, "#5a3a2e", 0, 46, ROOM_W, 2);

  // Rug
  rect(c, "#4d3d86", 36, 74, 74, 34);
  rect(c, "#8c78cf", 38, 76, 70, 30);
  rect(c, "#5e4c9e", 40, 78, 66, 26);
  for (let x = 46; x < 102; x += 8) {
    rect(c, "#8c78cf", x, 82, 3, 3);
    rect(c, "#8c78cf", x, 97, 3, 3);
  }

  // Window: night outside
  rect(c, "#d8cbb4", 14, 6, 36, 24);
  rect(c, "#131a3a", 16, 8, 32, 20);
  rect(c, "#f3e7b0", 38, 11, 5, 5);
  rect(c, "#131a3a", 37, 10, 3, 4);
  [[19, 11], [25, 15], [31, 10], [21, 20]].forEach(([x, y]) => rect(c, "#cfd8ff", x, y, 1, 1));
  rect(c, "#0b1026", 16, 22, 8, 6);
  rect(c, "#0b1026", 26, 19, 7, 9);
  rect(c, "#0b1026", 36, 23, 12, 5);
  rect(c, "#f5c65a", 28, 21, 1, 2);
  rect(c, "#f5c65a", 30, 24, 1, 2);
  rect(c, "#d8cbb4", 31, 8, 2, 20);
  rect(c, "#b9a98e", 12, 30, 40, 2);

  // Sofa
  rect(c, OUTLINE, 6, 33, 54, 24);
  rect(c, "#b4475f", 7, 34, 52, 12);
  rect(c, "#cf5f76", 9, 35, 23, 9);
  rect(c, "#cf5f76", 34, 35, 23, 9);
  rect(c, "#8f3249", 7, 46, 52, 9);
  rect(c, "#d96d83", 13, 45, 19, 6);
  rect(c, "#d96d83", 34, 45, 19, 6);
  rect(c, "#a33d54", 7, 41, 5, 14);
  rect(c, "#a33d54", 54, 41, 5, 14);
  rect(c, "#f0c35b", 14, 38, 8, 7);
  rect(c, "#d29f38", 14, 44, 8, 1);

  // Calendar, three dates crossed out
  rect(c, OUTLINE, 66, 11, 14, 18);
  rect(c, "#f4efe2", 67, 12, 12, 16);
  rect(c, "#d5495a", 67, 12, 12, 4);
  for (let y = 18; y < 27; y += 3) for (let x = 68; x < 78; x += 3) rect(c, "#b8b0a0", x, y, 2, 2);
  [[71, 18], [74, 21], [68, 24]].forEach(([x, y]) => rect(c, "#d5495a", x, y, 2, 2));

  // Kitchen counter with hob, bill and phone
  rect(c, "#5b7089", 86, 4, 40, 14);
  rect(c, "#6d849e", 87, 5, 18, 12);
  rect(c, "#6d849e", 107, 5, 18, 12);
  rect(c, "#d9e2ea", 103, 11, 1, 3);
  rect(c, "#d9e2ea", 108, 11, 1, 3);
  rect(c, OUTLINE, 85, 31, 42, 25);
  rect(c, "#e2dccf", 86, 32, 40, 8);
  rect(c, "#bdb5a5", 86, 39, 40, 2);
  rect(c, "#5b7089", 86, 41, 40, 14);
  rect(c, "#6d849e", 88, 43, 17, 11);
  rect(c, "#6d849e", 107, 43, 17, 11);
  rect(c, "#d9e2ea", 95, 45, 4, 1);
  rect(c, "#d9e2ea", 114, 45, 4, 1);
  rect(c, "#9aa5b1", 104, 28, 8, 7); // kettle
  rect(c, "#6f7a87", 106, 26, 4, 2);
  rect(c, "#6f7a87", 112, 29, 2, 3);
  rect(c, "#fffdf5", 90, 33, 9, 5); // bill
  rect(c, "#d5495a", 91, 34, 7, 1);
  rect(c, "#9c968a", 91, 36, 5, 1);
  rect(c, "#17131f", 117, 33, 6, 4); // phone
  rect(c, "#7fd6ff", 118, 34, 4, 2);

  // Front door
  rect(c, "#241c38", 133, 9, 22, 37);
  if (doorOpen) {
    rect(c, "#0d0a17", 135, 11, 18, 35);
    rect(c, "#e6c67a", 135, 40, 18, 6);
    rect(c, "#6b3f2a", 135, 11, 4, 35);
  } else {
    rect(c, "#8a5236", 135, 11, 18, 35);
    rect(c, "#73422b", 137, 14, 14, 11);
    rect(c, "#73422b", 137, 29, 14, 13);
    rect(c, "#f0c35b", 149, 27, 2, 2);
  }
  rect(c, "#8f7a4f", 133, 48, 22, 6); // mat
  rect(c, "#a58e5f", 134, 49, 20, 4);

  // Plant
  rect(c, "#c56b45", 6, 106, 10, 9);
  rect(c, "#a35334", 6, 113, 10, 2);
  rect(c, "#3e9a5b", 3, 97, 7, 7);
  rect(c, "#2f7d48", 9, 95, 8, 9);
  rect(c, "#56b873", 7, 92, 5, 9);
};

/** x, y is the point between the feet. step is 0 (still), 1 or 2. */
export const drawPerson = (c: Ctx, look: Look, x: number, y: number, dir: Dir, step: number) => {
  const l = Math.round(x) - 7;
  const bob = step ? -1 : 0;
  const t = Math.round(y) - 25 + bob;
  const side = dir === "left" || dir === "right";
  const flip = dir === "left";
  // Mirrors a rect inside the 14px-wide sprite when facing left.
  const r = (colour: string, rx: number, ry: number, w: number, h: number) =>
    rect(c, colour, l + (flip ? 14 - rx - w : rx), t + ry, w, h);

  c.fillStyle = "rgba(15,8,25,0.35)";
  c.fillRect(l + 1, Math.round(y) - 1, 12, 3);

  // Legs stay on the floor while the body bobs
  const legY = Math.round(y) - 6;
  const leg = (rx: number, lift: number) => {
    const lx = l + (flip ? 14 - rx - 4 : rx);
    rect(c, OUTLINE, lx - 1, legY - 1, 6, 7 - lift);
    rect(c, look.legs, lx, legY - 1, 4, 5 - lift);
    rect(c, "#e9e4f2", lx, legY + 4 - lift, 4, 1);
  };
  leg(3, step === 1 ? 2 : 0);
  leg(7, step === 2 ? 2 : 0);

  // Body
  r(OUTLINE, 1, 11, 12, 9);
  r(look.top, 2, 11, 10, 8);
  r(look.topDark, 2, 17, 10, 2);
  if (side) {
    r(look.topDark, 5, 12, 4, 5);
    r(look.skin, 5, 16, 4, 2);
  } else {
    r(look.topDark, 2, 12, 2, 5);
    r(look.topDark, 10, 12, 2, 5);
    r(look.skin, 2, 16, 2, 2);
    r(look.skin, 10, 16, 2, 2);
  }

  // Head
  r(OUTLINE, 1, 1, 12, 11);
  r(OUTLINE, 2, 0, 10, 1);
  r(look.hair, 2, 1, 10, 10);
  r(look.hairLight, 4, 1, 5, 1);
  if (dir === "down") {
    r(look.skin, 3, 5, 8, 6);
    r(look.shade, 3, 10, 8, 1);
    r(OUTLINE, 4, 7, 1, 2);
    r(OUTLINE, 9, 7, 1, 2);
    r(look.hair, 3, 4, 5, 2);
  } else if (side) {
    r(look.skin, 6, 5, 6, 6);
    r(look.shade, 6, 10, 6, 1);
    r(OUTLINE, 9, 7, 1, 2);
    r(look.hair, 6, 4, 5, 1);
  }
};

/** 32x32 head and shoulders of Sam. */
export const drawPortrait = (c: Ctx, mood: Mood) => {
  const bg = { neutral: "#3b3157", annoyed: "#5c2b3b", hurt: "#26375c", soft: "#24504a" }[mood];
  rect(c, bg, 0, 0, 32, 32);
  // Shoulders
  rect(c, OUTLINE, 4, 25, 24, 7);
  rect(c, SAM.top, 5, 26, 22, 6);
  rect(c, SAM.topDark, 5, 30, 22, 2);
  rect(c, SAM.shade, 13, 23, 6, 4);
  // Hair and face
  rect(c, OUTLINE, 7, 3, 18, 21);
  rect(c, OUTLINE, 9, 2, 14, 1);
  rect(c, SAM.hair, 8, 3, 16, 17);
  rect(c, SAM.hairLight, 11, 3, 8, 2);
  rect(c, SAM.skin, 10, 9, 12, 14);
  rect(c, SAM.shade, 10, 22, 12, 1);
  rect(c, SAM.hair, 10, 8, 8, 2);
  rect(c, SAM.hair, 10, 10, 3, 1);
  rect(c, SAM.shade, 15, 16, 2, 2);
  // Eyes
  const lookDown = mood === "hurt";
  [12, 18].forEach((x) => {
    if (mood === "soft") {
      rect(c, OUTLINE, x, 14, 2, 1);
      rect(c, OUTLINE, x - 1, 15, 1, 1);
      rect(c, OUTLINE, x + 2, 15, 1, 1);
    } else {
      rect(c, "#ffffff", x, 14, 2, 2);
      rect(c, OUTLINE, x + (x === 12 ? 1 : 0), lookDown ? 15 : 14, 1, lookDown ? 1 : 2);
    }
  });
  // Brows
  if (mood === "annoyed") {
    rect(c, OUTLINE, 11, 11, 2, 1);
    rect(c, OUTLINE, 13, 12, 2, 1);
    rect(c, OUTLINE, 19, 11, 2, 1);
    rect(c, OUTLINE, 17, 12, 2, 1);
  } else if (mood === "hurt") {
    rect(c, OUTLINE, 11, 12, 2, 1);
    rect(c, OUTLINE, 13, 11, 1, 1);
    rect(c, OUTLINE, 19, 12, 2, 1);
    rect(c, OUTLINE, 18, 11, 1, 1);
  } else {
    rect(c, SAM.hair, 11, 12, 3, 1);
    rect(c, SAM.hair, 18, 12, 3, 1);
  }
  // Mouth
  if (mood === "soft") {
    rect(c, "#8a3b3b", 14, 20, 4, 1);
    rect(c, "#8a3b3b", 13, 19, 1, 1);
    rect(c, "#8a3b3b", 18, 19, 1, 1);
  } else if (mood === "hurt") {
    rect(c, "#8a3b3b", 14, 19, 4, 1);
    rect(c, "#8a3b3b", 13, 20, 1, 1);
    rect(c, "#8a3b3b", 18, 20, 1, 1);
  } else {
    rect(c, "#8a3b3b", 14, 19, mood === "annoyed" ? 5 : 4, 1);
  }
};

export const drawMarker = (c: Ctx, x: number, y: number) => {
  rect(c, OUTLINE, x - 2, y - 1, 5, 9);
  rect(c, "#ffd75e", x - 1, y, 3, 4);
  rect(c, "#ffd75e", x - 1, y + 5, 3, 2);
};
