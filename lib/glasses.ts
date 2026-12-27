/**
 * The glasses in the portrait, traced from the photo. One lens is 1 wide; its outline is the distance
 * from the lens centre at each angle, as a short sum of waves, so it stays smooth at any size.
 */
const WAVES = [
  [0.45782, 0], [-0.0141, 0.01243], [0.05248, -0.01669], [0.01033, 0.02738],
  [-0.02624, 0.00522], [0.01271, 0.00746], [-0.00923, 0.00572], [-0.00013, -0.00361],
  [0.00215, 0.0018], [-0.00455, -0.0012], [0.00226, -0.00069], [-0.00121, 0.00109],
  [-0.00028, -0.00099], [0.00091, 0.00038], [-0.00078, -0.00017], [0.0005, -0.00032],
];

/** From the middle of the bridge to the centre of each lens. */
export const LENS_X = 0.647;

/** A point on the lens at the viewer's left, y up. Mirror x for the other lens. */
export function lensPoint(angle: number, grow = 0): [x: number, y: number] {
  const r = WAVES.reduce((sum, [c, s], k) => sum + c * Math.cos(k * angle) + s * Math.sin(k * angle), grow);
  return [r * Math.cos(angle), r * Math.sin(angle)];
}

/** Height of a lens for a width of 1, and the same outline as an SVG path filling a 1 × 1 box. */
export const LENS_H = 0.81;
export const lensPath =
  "M" +
  Array.from({ length: 72 }, (_, i) => {
    const [x, y] = lensPoint((i / 72) * 2 * Math.PI);
    return `${(0.5 + x).toFixed(4)} ${(0.5 - y / LENS_H).toFixed(4)}`;
  }).join("L") +
  "Z";

/** Where they sit in the portrait, as fractions of its width. The head leans a little, so they do too. */
export const WORN = { x: 0.518, y: 0.3931, lens: 0.1372, roll: 0.0427 };

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before a, 1 after b, with no jolt at either end. */
export const ramp = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export type Box = { x: number; y: number; w: number; h: number };

/** The stage is taller than it is wide: a phone. One lens fills it, so the view passes from lens to lens. */
export const isTall = (w: number, h: number) => w / h < 0.85;

/**
 * One frame of the film at progress p (0 to 1). Everything is in stage pixels, y down.
 * The camera leans in on the glasses while the face behind them loses focus and light →
 * they turn round to show the wearer's side → both halves of the work are sharp through them →
 * they are put on, and everything is sharp.
 */
export function shot(p: number, w: number, h: number, photo: Box) {
  const tall = isTall(w, h);
  const worn = { x: photo.x + WORN.x * photo.w, y: photo.y + WORN.y * photo.w, lens: WORN.lens * photo.w };
  const middle = { x: w / 2, y: h * (tall ? 0.45 : 0.47) };

  const lean = ramp(p, 0.03, 0.3);
  const loose = ramp(p, 0.22, 0.36);
  const turn = ramp(p, 0.26, 0.58);
  const near = ramp(p, 0.5, 0.67);
  const on = clamp((p - 0.8) / 0.15) ** 3;

  const turning = tall ? w * 0.34 : Math.min(w * 0.2, h * 0.34);
  const viewing = tall ? w * 0.9 : Math.min(w * 0.335, h * 0.6);
  const lens = mix(mix(worn.lens, turning, lean), viewing, near) * mix(1, 7, on);
  // On a phone: the left lens first, then the right one.
  const pan = tall ? mix(1, -1, ramp(p, 0.7, 0.8)) * near : 0;
  const at = { x: mix(worn.x, middle.x, lean), y: mix(worn.y, middle.y, lean) };

  return {
    /** The photo grows about the glasses exactly as they do, so the drawn pair stays on the photographed one. */
    from: worn,
    at,
    zoom: mix(1, turning / worn.lens, lean),
    photoBlur: 34 * ramp(p, 0.05, 0.22),
    photoLight: 1 - ramp(p, 0.17, 0.31),
    worldLight: ramp(p, 0.46, 0.63),
    worldBlur: 24 * (1 - ramp(p, 0.82, 0.92)),
    /** Which part of the world is behind the middle of the stage: 0 its left half, 1 its right half. */
    look: 0.5 - pan / 2,
    glasses: {
      x: at.x + pan * LENS_X * lens,
      y: at.y,
      lens,
      yaw: Math.PI * turn,
      pitch: -0.2 * Math.sin(Math.PI * turn),
      roll: WORN.roll * (1 - loose) - 0.1 * Math.sin(Math.PI * turn),
      /** How solid the drawn frames are: they come up over the photographed ones, and melt away once they are on. */
      solid: ramp(p, 0.03, 0.075) * (1 - ramp(p, 0.87, 0.935)),
      /** 0 while they sit on the face, 1 when they are free to move with the pointer. */
      loose: loose * (1 - on),
      /** How much of the temples has come out from behind the face, in lens widths. */
      temples: 0.16 + 3 * ramp(p, 0.16, 0.34),
    },
  };
}

/** Size of the picture of both halves, as it was drawn. Each half is composed around the middle of its lens. */
const WORLD = { wide: { w: 1440, h: 900 }, tall: { w: 880, h: 900 } };

/** Where that picture lies on the stage: it covers a wide stage, and runs off a tall one sideways. */
export function worldBox(w: number, h: number, look: number): Box {
  const tall = isTall(w, h);
  const world = tall ? WORLD.tall : WORLD.wide;
  const s = tall ? Math.max(w / 400, h / 900) : Math.max(w / 1440, h / 900);
  return {
    // A quarter in is the middle of the left half.
    x: w / 2 - world.w * s * (tall ? 0.25 + look / 2 : 0.5),
    y: h * (tall ? 0.45 : 0.47) - world.h * s * 0.47,
    w: world.w * s,
    h: world.h * s,
  };
}
