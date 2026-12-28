import { clamp, WORN } from "./glasses";
import { getTheme } from "./theme";

/**
 * The intro, drawn by the graphics card alone: every grain knows its places from the start, and the
 * shaders work out where it is from the time. The processor only passes the time on, so it stays smooth.
 * By night the grains are light, added to a dark ground. By day they are shade: the same sums, taken away from a light one.
 */

/** Seconds at which the grains set out for the name, leave it as it comes down, and settle as the portrait, and at which the page opens. */
const NAME = 0.55;
const LEAVE = 2.15;
const FACE = 2.7;
const OPEN = 4.1;
/** How long the name takes to come down to its place on the page. */
const FALL = 1.35;

/** WebGL drawn by the processor takes every core it can get. Some browsers admit to it, others only show it in the name. */
export function canRender3d() {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

const SHARED = `#version 300 es
precision highp float;
uniform vec2 uStage;
uniform float uTime;
uniform bool uDay;
// The curl of a few waves, each finer one riding on the coarser: a current that never piles up, like smoke.
vec2 current(vec2 p, float t) {
  vec2 v = vec2(0.0);
  float size = 1.0;
  for (int i = 0; i < 5; i++) {
    float turn = float(i) * 2.399;
    vec2 way = vec2(cos(turn), sin(turn));
    v += size * cos(dot(p, way) + t * (0.7 + 0.3 * float(i)) + turn) * vec2(-way.y, way.x);
    p = p * 1.75 + v * 0.55;
    size *= 0.6;
  }
  return v;
}
// Grains take a second to their places. The letters turn solid while the last of them settle.
float ease(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }
float firm(float x) { return smoothstep(0.9, 1.15, x); }
// Grains come and go from left to right, in uneven patches.
float late(vec2 at) { return 0.34 * at.x / uStage.x + 0.18 * (0.5 + 0.5 * current(at / uStage.y * 3.0, 0.0).x); }
// Where a point is from the light that passes over the words: 0 in the beam, negative once it has gone by.
float beam(vec2 at, float from) { return (at.x + 0.35 * at.y - uStage.x * mix(-0.25, 1.6, (uTime - from) / 1.15)) / (uStage.x * 0.085); }
`;

const DUST = `${SHARED}
uniform float uPixel, uCount;
uniform vec2 uGlasses;
uniform vec3 uStarts;
// How far the name still is from its place on the page.
uniform float uFall;
in vec2 aName;
in vec4 aEnd, aTint;
out vec3 vLight;
out float vSoft;
// Loose dust hangs in ribbons that twist as they drift. x and y are its place, z is how much the satin shines there.
vec3 ribbon(float along, float seed) {
  float n = floor(seed * 7.0), across = fract(seed * 7.0) * 2.0 - 1.0;
  float r = 0.5 * (uStage.y + min(uStage.x, uStage.y));
  float twist = along * 7.0 + n * 2.6 + uTime * 1.5;
  float bend = 0.17 * sin(along * 3.4 + n * 1.35 + uTime * 0.8) + 0.05 * sin(along * 8.3 - n * 2.1 - uTime * 0.7);
  float wide = 0.05 + 0.1 * abs(sin(along * 2.2 + n * 1.9));
  vec2 p = vec2(uStage.x * (1.24 * along - 0.12) + r * 0.06 * across * sin(twist), 0.46 * uStage.y + r * (bend + across * wide * cos(twist)));
  return vec3(p + current(p / uStage.y * 3.2, uTime * 0.5) * r * 0.03, pow(abs(sin(twist + 0.5)), 5.0));
}
void main() {
  vec2 name = aName + vec2(0.0, uFall), last = aEnd.xy, seed = aEnd.zw;
  float face = aTint.a, h = uStage.y;
  vec3 loft = ribbon(float(gl_VertexID) / uCount, seed.y);

  float toName = uTime - uStarts.x - late(aName), toLeave = toName + uStarts.x - uStarts.y;
  float a = ease(toName), b = face * ease(toLeave);
  float c = face * ease((uTime - uStarts.z - 0.62 * min(distance(last, uGlasses) / (0.45 * h), 1.0) - 0.12 * seed.x) / 0.8);

  vec2 away = loft.xy - name;
  float turn = 0.6 * sin(3.14159 * a);
  vec2 p = name + (1.0 - a) * vec2(cos(turn) * away.x - sin(turn) * away.y, sin(turn) * away.x + cos(turn) * away.y);

  float flight = sin(3.14159 * b);
  p = mix(p, loft.xy - vec2(0.0, 0.05 * h), b) + (current(p / h * 3.1, uTime * 0.7) * 0.13 + (seed - 0.5) * 0.05) * h * flight;
  p = mix(p, last, c) + current(p / h * 2.6 + 5.0, uTime * 0.6) * h * 0.06 * sin(3.14159 * c);

  float still = max(a * (1.0 - b), c);
  float loose = 1.0 - still;

  // Loose grains drift out of focus, as they would in front of a lens. Few of them get large: that is enough, and cheap.
  float luck = fract(seed.x * 57.3 + seed.y * 91.7);
  float depth = loose * abs(current(p / h * 1.4 + 9.0, uTime * 0.4).y + (seed.x - 0.5) * 1.6);
  float bokeh = smoothstep(0.9975, 1.0, luck) * smoothstep(0.1, 1.2, depth);
  float size = mix(mix(1.1 + 0.6 * seed.x, 2.0 + 0.9 * seed.x, c), 1.3 + 0.9 * depth, loose) + bokeh * 0.055 * h;

  vec3 color = uDay ? vec3(0.96, 0.93, 0.86) : mix(vec3(0.72, 0.75, 0.82), vec3(1.0), seed.x);
  color = mix(color, uDay ? vec3(0.74, 0.8, 0.1) : vec3(0.66, 0.64, 1.0), loose * (0.12 + 0.6 * step(0.86, luck)));
  color = mix(color, aTint.rgb, c);

  // One light crosses the stage. Dust that it does not reach stays dim.
  float key = (p.x + 0.35 * p.y - uStage.x * mix(-0.2, 1.5, uTime / 1.5)) / (uStage.x * 0.34);
  float lit = 0.3 + 0.7 * exp(-key * key) + 0.5 * smoothstep(uStarts.y, uStarts.y + 0.6, uTime) + 0.8 * loose * loft.z;
  float glitter = pow(0.5 + 0.5 * sin(uTime * (2.0 + 5.0 * seed.x) + luck * 60.0), 18.0);
  // Once the letters are solid, only a glitter is left on them.
  float solid = firm(toName) * (1.0 - smoothstep(0.0, 0.1, b));
  float power = mix(0.62 * lit + 0.6 * glitter + 0.5 * sin(3.14159 * a), 0.03 + 0.22 * glitter, solid);
  power = mix(power, 0.78, c);
  power *= mix(1.0, 0.1, bokeh) * smoothstep(0.0, 0.5, uTime - 0.2 * seed.x);

  // Grains smaller than a pixel are drawn as one, only fainter.
  float drawn = size * uPixel;
  power *= min(1.0, drawn * drawn);
  vLight = color * power;
  vSoft = mix(0.7, 0.6, bokeh);
  gl_PointSize = max(drawn, 1.0);
  gl_Position = vec4(p / uStage * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

const DOT = `#version 300 es
precision mediump float;
in vec3 vLight;
in float vSoft;
out vec4 color;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  // Alpha 0 adds the light to whatever is there.
  color = vec4(vLight * (1.0 - smoothstep(1.0 - vSoft, 1.0, r)), 0.0);
}`;

const SHEET = `${SHARED}
uniform vec4 uBox;
out vec2 vAt;
void main() {
  vAt = uBox.xy + vec2(gl_VertexID & 1, gl_VertexID >> 1) * uBox.zw;
  gl_Position = vec4(vAt / uStage * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;

/** The background of `.intro` in globals.css once more. A see-through canvas would lose the grains: a browser that converts colours for the screen drops light without opacity. */
const GROUND = `${SHARED}
in vec2 vAt;
out vec4 color;
void main() {
  float far = min(length((vAt / uStage - vec2(0.5, 0.46)) / vec2(0.7, 0.55)), 1.0);
  color = vec4((uDay ? mix(vec3(255.0), vec3(239.0, 240.0, 244.0), far) : mix(vec3(22.0, 24.0, 29.0), vec3(10.0, 11.0, 13.0), far)) / 255.0, 1.0);
}`;

/** The letters turn solid where the grains have arrived. */
const LETTERS = `${SHARED}
uniform vec4 uBox;
uniform float uWhen;
uniform vec2 uRise;
uniform sampler2D uPicture;
uniform bool uGlow;
in vec2 vAt;
out vec4 color;
void main() {
  float ink = texture(uPicture, (vAt - uBox.xy) / uBox.zw).a;
  if (ink == 0.0) discard;
  ink *= firm(uTime - late(vAt) - uWhen);
  float d = beam(vAt, uWhen + 0.8);
  vec3 metal = mix(vec3(0.95, 0.957, 0.965), vec3(0.6, 0.63, 0.67), smoothstep(uRise.x, uRise.y, vAt.y));
  // The beam leaves the metal lit behind it, with a trace of violet at its edge, like the coating of the lenses.
  vec3 light = metal * mix(0.5, 1.0, smoothstep(0.9, -0.9, d)) + vec3(0.9) * exp(-d * d * 4.0) + vec3(0.2, 0.18, 0.5) * exp(-(d - 0.8) * (d - 0.8) * 3.0);
  if (uDay) {
    vec3 dark = mix(vec3(0.059, 0.067, 0.082), vec3(0.349, 0.38, 0.424), smoothstep(uRise.x, uRise.y, vAt.y));
    light = mix(dark, vec3(0.62, 0.63, 0.68), 0.6 * smoothstep(-0.9, 0.9, d)) + vec3(0.2, 0.17, 0.62) * exp(-d * d * 3.0);
    // What the soft shadow around them is made from is what they take away.
    if (uGlow) light = 1.0 - light;
  }
  color = vec4(light * ink, ink);
}`;

const GLOW = `${SHARED}
uniform sampler2D uPicture;
uniform vec4 uSpread;
in vec2 vAt;
out vec4 color;
void main() {
  vec2 uv = vec2(vAt.x / uStage.x, 1.0 - vAt.y / uStage.y);
  vec3 sum = texture(uPicture, uv).rgb;
  if (uSpread.x + uSpread.y > 0.0) sum *= 0.227;
  for (int i = 1; i < 5 && uSpread.x + uSpread.y > 0.0; i++) {
    float share = i == 1 ? 0.1945 : i == 2 ? 0.1216 : i == 3 ? 0.054 : 0.0162;
    sum += (texture(uPicture, uv + uSpread.xy * float(i)).rgb + texture(uPicture, uv - uSpread.xy * float(i)).rgb) * share;
  }
  // A grain finer than one step of brightness hides the steps in soft light.
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453) / 255.0;
  color = vec4(max(sum - uSpread.w, 0.0) * uSpread.z + grain, 0.0);
}`;

type Box = { x: number; y: number; w: number; h: number };
type Grain = { x: number; y: number; from: number };

/** `count` points spread evenly over a picture by the weight of its pixels, column by column from left to right. */
function scatter({ width, height }: ImageData, box: Box, count: number, weigh: (at: number) => number): Grain[] {
  const weights = new Float32Array(width * height);
  let sum = 0;
  for (let i = 0; i < weights.length; i++) sum += weights[i] = weigh(i * 4);
  const grains: Grain[] = [];
  let seen = 0;
  let luck = 0.5;
  for (let x = 0; x < width; x++)
    for (let y = 0; y < height; y++) {
      seen += weights[y * width + x];
      while (grains.length < count && seen * count > (grains.length + luck) * sum) {
        luck = Math.random();
        grains.push({ x: box.x + ((x + Math.random()) / width) * box.w, y: box.y + ((y + Math.random()) / height) * box.h, from: (y * width + x) * 4 });
      }
    }
  // Neighbours swap places, or the columns would show as lines on the way.
  for (let i = 0; i < grains.length; i++) {
    const j = Math.min(grains.length - 1, i + Math.floor(Math.random() * count * 0.05));
    [grains[i], grains[j]] = [grains[j], grains[i]];
  }
  return grains;
}

/** Plays the intro in `box` from second `time` on, with `text` ending up where `title` stands, and calls back when the page may be shown. Returns a way to stop, which tells how far it got. */
export function play(box: HTMLElement, text: string, title: HTMLElement, photo: HTMLImageElement, onOpen: () => void, time: number) {
  const day = getTheme() === "light";
  const canvas = box.appendChild(document.createElement("canvas"));
  canvas.ariaHidden = "true";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" })!;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  let pixel = Math.min(devicePixelRatio, 3, Math.max(1, Math.sqrt(6e6 / (w * h))));
  canvas.width = Math.round(w * pixel);
  canvas.height = Math.round(h * pixel);

  const program = (vertex: string, fragment: string) => {
    const made = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) || "The intro's shaders do not work here");
    return { made, at: (name: string) => gl.getUniformLocation(made, name) };
  };
  const dust = program(DUST, DOT);
  const ground = program(SHEET, GROUND);
  const letters = program(SHEET, LETTERS);
  const glow = program(SHEET, GLOW);

  const texture = (source: HTMLCanvasElement | null, width = 0, height = 0) => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return made;
  };

  // The name is written exactly as the page writes it, letter by letter, so that the page can take over unseen.
  const style = getComputedStyle(title);
  // Safari takes the width of the letters from the canvas itself, and only if that stands in the page.
  const sheet = box.appendChild(document.createElement("canvas"));
  sheet.hidden = true;
  sheet.style.fontStretch = style.fontStretch;
  const pen = sheet.getContext("2d", { willReadFrequently: true })!;
  const size = parseFloat(style.fontSize);
  const track = parseFloat(style.letterSpacing);
  const font = `${style.fontWeight} semi-expanded ${size}px ${style.fontFamily}`;
  const place = title.getBoundingClientRect();
  pen.font = font;
  const { fontBoundingBoxAscent, fontBoundingBoxDescent } = pen.measureText(text);
  const up = Math.round(fontBoundingBoxAscent);
  const baseline = place.top + Math.floor((place.height - up - Math.round(fontBoundingBoxDescent)) / 2) + up;
  const line = { x: 0, y: baseline - size, w, h: size * 1.35 };
  sheet.width = Math.round(w * pixel);
  sheet.height = Math.round(line.h * pixel);
  pen.scale(pixel, pixel);
  pen.font = font;
  [...text].forEach((letter, i) => pen.fillText(letter, place.left + pen.measureText(text.slice(0, i + 1)).width - pen.measureText(letter).width + i * track, size));
  const written = pen.getImageData(0, 0, sheet.width, sheet.height);
  const name = texture(sheet);
  // It appears in the middle of the screen.
  const middle = innerHeight * 0.46 + size * 0.3 - baseline;

  // Two grains in five stay with the name, the others leave it and become the portrait.
  const count = Math.round(clamp((w * h) / 11, 30000, 120000));
  const stays = (i: number) => i % 5 < 2;
  const places = scatter(written, line, count, (at) => written.data[at + 3]);
  const grains = new Float32Array(count * 10);
  for (let i = 0; i < count; i++) {
    const { x, y } = places[i] ?? places[0];
    grains.set([x, y, x, y, Math.random(), Math.random(), 0.5, 0.55, 0.7, stays(i) ? 0 : 1], i * 10);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, grains, gl.DYNAMIC_DRAW);
  let every = 1;
  const thin = (step: number) => {
    every = step;
    for (const [label, length, from] of [["aName", 2, 0], ["aEnd", 4, 8], ["aTint", 4, 24]] as const) {
      const at = gl.getAttribLocation(dust.made, label);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, length, gl.FLOAT, false, 40 * every, from);
    }
  };
  thin(1);

  const face = photo.getBoundingClientRect();
  const portrait = () => {
    if (gl.isContextLost()) return;
    sheet.width = sheet.height = 480;
    pen.drawImage(photo, 0, 0, 480, 480);
    const image = pen.getImageData(0, 0, 480, 480);
    // By day a grain brings what the photo takes away from the page.
    const value = (at: number, k: number) => (day ? Math.max(0, 241 - image.data[at + k]) : image.data[at + k]) * (image.data[at + 3] / 255);
    const bright = (at: number) => value(at, 0) * 0.3 + value(at, 1) * 0.59 + value(at, 2) * 0.11;
    // There the page comes up between the suit and the name: `.hero-word::before` in globals.css.
    const shown = (at: number) => (day ? clamp((place.top + 0.2 * size - face.top - (at / 1920 / 480) * face.height) / (0.42 * size)) : 1);
    const points = scatter(image, { x: face.left, y: face.top, w: face.width, h: face.height }, Math.floor((count * 3) / 5), (at) => shown(at) * Math.max(0, bright(at) - 12) ** 0.55);
    // On a first visit Safari draws nothing while it prepares the photo for the screen. Then it is asked again.
    if (!points.length) return void setTimeout(portrait, 50);
    // On a small screen the grains crowd. Together they still give the same light.
    const crowd = Math.max(1, (14 * points.length) / (face.width * face.height));
    let next = 0;
    for (let i = 0; i < count; i++) {
      if (stays(i)) continue;
      const { x, y, from } = points[next++] ?? points[0];
      grains.set([x, y], i * 10 + 2);
      // Half silver: the photo brings the full colour. Where the grains lie closer, each one gives less light.
      const grey = bright(from);
      const share = crowd * 510 * Math.max(0.05, grey / 255) ** 0.55;
      grains.set([0, 1, 2].map((k) => (value(from, k) + grey) / share), i * 10 + 6);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, grains);
  };
  photo.decode().then(portrait).catch(console.error);

  // The glow is made at a third of the size, where a wide blur costs next to nothing.
  const low = { w: Math.round(w / 3), h: Math.round(h / 3) };
  const [one, two] = [0, 1].map(() => {
    const picture = texture(null, low.w, low.h);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    return { picture, buffer };
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const target = (to: { buffer: WebGLFramebuffer } | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to && to.buffer);
    gl.viewport(0, 0, to ? low.w : canvas.width, to ? low.h : canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };
  const load = ({ made, at }: typeof dust, time: number) => {
    gl.useProgram(made);
    gl.uniform2f(at("uStage"), w, h);
    gl.uniform1f(at("uTime"), time);
    gl.uniform1i(at("uDay"), +day);
  };
  /** On the screen, light is added by night and taken away by day. */
  const mixing = (on: boolean) => gl.blendEquation(on && day ? gl.FUNC_REVERSE_SUBTRACT : gl.FUNC_ADD);
  const clean = () => {
    target(null);
    load(ground, 0);
    gl.uniform4f(ground.at("uBox"), 0, 0, w, h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  // At once, or the canvas would be black until the first grains.
  clean();
  const scene = (time: number, scale: number) => {
    const left = 1 - clamp((time - LEAVE) / FALL);
    const fall = middle * left ** 3 * (left * (left * 6 - 15) + 10);
    load(letters, time);
    gl.bindTexture(gl.TEXTURE_2D, name);
    gl.uniform4f(letters.at("uBox"), line.x, line.y + fall, line.w, line.h);
    gl.uniform2f(letters.at("uRise"), baseline - size * 0.62 + fall, baseline + size * 0.02 + fall);
    gl.uniform1f(letters.at("uWhen"), NAME);
    gl.uniform1i(letters.at("uGlow"), +(scale < 1));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    mixing(scale >= 1);
    load(dust, time);
    // Fewer grains are larger, so that the picture stays as dense.
    gl.uniform1f(dust.at("uPixel"), scale * Math.sqrt(every));
    gl.uniform1f(dust.at("uCount"), count / every);
    gl.uniform3f(dust.at("uStarts"), NAME, LEAVE, FACE);
    gl.uniform1f(dust.at("uFall"), fall);
    gl.uniform2f(dust.at("uGlasses"), face.left + WORN.x * face.width, face.top + WORN.y * face.height);
    gl.drawArrays(gl.POINTS, 0, Math.floor(count / every));
    mixing(false);
  };
  const blur = (time: number, from: typeof one, to: typeof one | null, x: number, y: number, strength: number, floor = 0) => {
    if (to) target(to);
    load(glow, time);
    gl.bindTexture(gl.TEXTURE_2D, from.picture);
    gl.uniform4f(glow.at("uBox"), 0, 0, w, h);
    gl.uniform4f(glow.at("uSpread"), x / low.w, y / low.h, strength, floor);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  let last = 0;
  let late = 0;
  let open = false;
  const end = () => {
    if (!open) onOpen();
    open = true;
  };
  const gaps: number[] = [];
  let frame = requestAnimationFrame(function tick(now) {
    frame = requestAnimationFrame(tick);
    const gap = now - (last || now);
    last = now;
    // The first frames stay empty. They show the screen's own pace, which a phone that saves power halves.
    if (gaps.length < 4) return void gaps.push(gap || Infinity);
    // A hiccup holds the film up for a moment instead of making it jump.
    time += Math.min(gap / 1000, 1 / 20);
    // A device that falls behind gets half the dust and coarser pixels, then half of that, and at last the page itself.
    late = Math.max(0, late + (gap > Math.max(20, Math.min(...gaps) * 1.4) ? 1 : -1));
    if (late > 5) {
      late = 0;
      if (every < 4) {
        thin(every * 2);
        pixel = Math.min(pixel, 1);
        canvas.width = Math.round(w * pixel);
        canvas.height = Math.round(h * pixel);
      } else if (gap > 50) end();
    }
    target(one);
    scene(time, low.w / w);
    blur(time, one, two, 1, 0, 5, 0.9);
    blur(time, two, one, 0, 1, 1);
    blur(time, one, two, 3, 0, 1);
    blur(time, two, one, 0, 2.2, 1);
    blur(time, one, two, 8, 0, 1);
    clean();
    scene(time, pixel);
    mixing(true);
    blur(time, two, null, 0, 0, day ? 0.4 : 1);
    mixing(false);
    if (time > OPEN) end();
  });

  return () => {
    cancelAnimationFrame(frame);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
    sheet.remove();
    return time;
  };
}
