"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are changed in place on every frame, outside of rendering */

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp, LENS_X, lensPoint, shot, worldBox, type Box } from "@/lib/glasses";
import { useTheme } from "@/lib/theme";

export type FilmProps = {
  /** Scroll progress of the hero, 0 to 1. */
  progress: RefObject<number>;
  /** The portrait on the page: the scene takes over from it without a visible change. */
  photo: RefObject<HTMLElement | null>;
  /** Phones and tablets: the smaller portrait. */
  lite: boolean;
  /** An upright screen gets its own picture of both halves. */
  tall: boolean;
  /** Called with the smoothed progress on every drawn frame, so the captions keep step. */
  onFrame: (p: number) => void;
  onReady: () => void;
  /** The graphics context was taken away, or the device is too slow to enjoy this. */
  onFail: () => void;
};

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** The front of the frame follows the face: it bends back towards the temples. */
const wrap = (x: number) => -(x * x) / 8.4;

/** Pulls a rounded bar along a path. `side` is the direction its height follows; width lies across it. */
function bar(path: THREE.Vector3[], side: THREE.Vector3, width: number[], height: number[], closed = false) {
  const ring = 16;
  const at = (list: number[], i: number) => {
    const f = (i / (path.length - 1)) * (list.length - 1);
    const k = Math.min(Math.floor(f), list.length - 2);
    return list.length === 1 ? list[0] : list[k] + (list[k + 1] - list[k]) * (f - k);
  };
  const points: number[] = [];
  const index: number[] = [];
  path.forEach((p, i) => {
    const before = path[closed ? (i - 1 + path.length) % path.length : Math.max(i - 1, 0)];
    const after = path[closed ? (i + 1) % path.length : Math.min(i + 1, path.length - 1)];
    const along = after.clone().sub(before).normalize();
    const across = along.clone().cross(side).normalize();
    const up = across.clone().cross(along);
    // Open ends close in a small dome.
    const end = closed ? 1 : Math.sqrt(1 - (1 - clamp(Math.min(i, path.length - 1 - i) / 3)) ** 2);
    for (let j = 0; j < ring; j++) {
      const a = (j / ring) * 2 * Math.PI;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const soft = (Math.abs(c) ** 3.2 + Math.abs(s) ** 3.2) ** (-1 / 3.2) / 2;
      const q = p.clone().addScaledVector(across, c * soft * at(width, i) * end).addScaledVector(up, s * soft * at(height, i) * end);
      points.push(q.x, q.y, q.z);
    }
  });
  const rows = closed ? path.length : path.length - 1;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < ring; j++) {
      const a = i * ring + j;
      const b = i * ring + ((j + 1) % ring);
      const c = ((i + 1) % path.length) * ring + j;
      const d = ((i + 1) % path.length) * ring + ((j + 1) % ring);
      index.push(a, b, c, b, d, c);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const curve = (points: THREE.Vector3[], steps: number) => new THREE.CatmullRomCurve3(points, false, "centripetal").getPoints(steps);

/** Keeps only what the materials read, so parts from different builders can be merged. */
function part(geometry: THREE.BufferGeometry) {
  for (const name of Object.keys(geometry.attributes)) if (name !== "position" && name !== "normal") geometry.deleteAttribute(name);
  return geometry;
}

function buildGlasses() {
  const metal: THREE.BufferGeometry[] = [];
  const tips: THREE.BufferGeometry[] = [];
  const pads: THREE.BufferGeometry[] = [];
  const lenses: THREE.BufferGeometry[] = [];
  const front = v(0, 0, 1);
  const up = v(0, 1, 0);

  for (const s of [-1, 1]) {
    const rim = Array.from({ length: 200 }, (_, i) => {
      const [x, y] = lensPoint((i / 200) * 2 * Math.PI);
      const gx = s * (LENS_X - x);
      return v(gx, y, wrap(gx));
    });
    metal.push(bar(rim, front, [0.023], [0.05], true));

    // End piece, hinge and temple.
    const edge = wrap(1.14);
    metal.push(bar(curve([v(s * 1.132, 0.243, edge), v(s * 1.19, 0.25, edge - 0.008), v(s * 1.262, 0.257, edge - 0.045), v(s * 1.294, 0.26, edge - 0.13)], 26), up, [0.034, 0.026], [0.052, 0.046]));
    const barrel = new THREE.CylinderGeometry(0.024, 0.024, 0.064, 20);
    barrel.translate(s * 1.278, 0.26, edge - 0.15);
    metal.push(part(barrel));
    metal.push(bar(curve([v(s * 1.297, 0.26, edge - 0.15), v(s * 1.3, 0.258, edge - 0.5), v(s * 1.29, 0.25, edge - 1.3), v(s * 1.27, 0.24, edge - 2)], 40), up, [0.018, 0.016], [0.05, 0.036]));
    tips.push(bar(curve([v(s * 1.274, 0.242, edge - 1.78), v(s * 1.262, 0.23, edge - 2.12), v(s * 1.24, 0.12, edge - 2.42), v(s * 1.205, -0.14, edge - 2.66)], 40), up, [0.03, 0.036, 0.03], [0.05, 0.074, 0.08]));

    // Nose pad on its arm.
    metal.push(bar(curve([v(s * 0.158, 0.08, wrap(0.16) - 0.015), v(s * 0.166, 0.05, -0.1), v(s * 0.2, 0, -0.165), v(s * 0.236, -0.04, -0.15)], 24), front, [0.014], [0.014]));
    const ball = new THREE.SphereGeometry(0.021, 16, 12);
    ball.translate(s * 0.238, -0.042, -0.15);
    metal.push(part(ball));
    const pad = new THREE.SphereGeometry(1, 28, 18);
    pad.scale(0.036, 0.082, 0.014);
    pad.rotateY(s * -0.55);
    pad.rotateZ(s * 0.32);
    pad.translate(s * 0.247, -0.085, -0.17);
    pads.push(part(pad));

    // The lens: rings from its centre out to the rim, bulging a little.
    const rings = 14;
    const turnSteps = 96;
    const position: number[] = [];
    const shape: number[] = [];
    const index: number[] = [];
    for (let r = 0; r <= rings; r++)
      for (let i = 0; i < turnSteps; i++) {
        const k = r / rings;
        const [x, y] = lensPoint((i / turnSteps) * 2 * Math.PI, -0.004);
        const gx = s * (LENS_X - x * k);
        position.push(gx, y * k, wrap(gx) + 0.035 * (1 - k * k));
        shape.push(-s * x * k, y * k, k);
        if (r === rings) continue;
        const a = r * turnSteps + i;
        const b = r * turnSteps + ((i + 1) % turnSteps);
        const faces = [a, a + turnSteps, b, b, a + turnSteps, b + turnSteps];
        index.push(...(s < 0 ? faces : faces.reverse()));
      }
    const lens = new THREE.BufferGeometry();
    lens.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    lens.setAttribute("aShape", new THREE.Float32BufferAttribute(shape, 3));
    lens.setIndex(index);
    lens.computeVertexNormals();
    lenses.push(lens);
  }

  // Double bridge: a straight brow bar over a short arch.
  metal.push(bar(curve([v(-0.5, 0.372, wrap(0.5) + 0.02), v(-0.25, 0.345, 0.012), v(0, 0.335, 0.026), v(0.25, 0.345, 0.012), v(0.5, 0.372, wrap(0.5) + 0.02)], 48), front, [0.02], [0.03]));
  metal.push(bar(curve([v(-0.152, 0.142, wrap(0.15)), v(-0.08, 0.16, 0.012), v(0, 0.167, 0.02), v(0.08, 0.16, 0.012), v(0.152, 0.142, wrap(0.15))], 32), front, [0.034, 0.024, 0.022, 0.024, 0.034], [0.04]));

  return { metal: mergeGeometries(metal), tips: mergeGeometries(tips), pads: mergeGeometries(pads), lenses: mergeGeometries(lenses) };
}

/** Soft boxes in a black studio. The metal reflects a baked copy, the lens coating reads it directly. */
const STUDIO = /* glsl */ `
  float panel(vec3 d, vec3 at, vec2 size, float soft) {
    vec3 n = normalize(at);
    vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), n));
    vec3 w = cross(n, u);
    float f = dot(d, n);
    if (f <= 0.0) return 0.0;
    vec2 q = abs(vec2(dot(d, u), dot(d, w)) / f) - size;
    return (1.0 - smoothstep(-soft, soft, q.x)) * (1.0 - smoothstep(-soft, soft, q.y));
  }
  vec3 studio(vec3 d, float s) {
    vec3 light = vec3(0.018, 0.02, 0.026) * (1.2 + d.y);
    light += vec3(1.0, 0.98, 0.95) * 7.5 * panel(d, vec3(-0.35, 1.0, 0.42), vec2(0.85, 0.3), 0.06 * s);
    light += vec3(0.93, 0.96, 1.0) * 9.0 * panel(d, vec3(-1.0, 0.12, 0.42), vec2(0.13, 1.15), 0.04 * s);
    light += vec3(0.78, 0.8, 1.0) * 5.0 * panel(d, vec3(1.0, 0.28, 0.24), vec2(0.22, 0.8), 0.06 * s);
    light += vec3(0.9, 0.94, 1.0) * 4.0 * panel(d, vec3(0.3, -0.5, -1.0), vec2(0.5, 0.12), 0.08 * s);
    light += vec3(1.0) * 6.0 * panel(d, vec3(0.45, 0.35, -1.0), vec2(0.1, 0.7), 0.05 * s);
    light += vec3(1.0, 0.97, 0.93) * 2.2 * panel(d, vec3(-0.3, 0.42, 1.0), vec2(0.34, 0.2), 0.03 * s);
    return light;
  }`;

/** What is in front of the viewer at stage pixel p, out of focus by `blur` pixels. */
const VIEW = /* glsl */ `
  uniform sampler2D uLow;
  uniform sampler2D uLit;
  uniform sampler2D uWorld;
  uniform vec4 uPhoto;
  uniform vec4 uEye;
  uniform vec4 uWorldBox;
  uniform vec3 uLamp;
  uniform float uZoom;
  uniform float uPhotoLight;
  uniform float uWorldLight;
  uniform float uDpr;
  uniform vec3 uPage;

  vec4 spline(float a) {
    return vec4(a * (a * (3.0 - a) - 3.0) + 1.0, a * a * (3.0 * a - 6.0) + 4.0, a * (a * (3.0 - 3.0 * a) + 3.0) + 1.0, a * a * a) / 6.0;
  }
  vec3 smoothed(sampler2D map, vec2 uv, int lod) {
    vec2 size = vec2(textureSize(map, lod));
    vec2 q = uv * size - 0.5;
    vec2 f = fract(q);
    q -= f;
    vec4 x = spline(f.x);
    vec4 y = spline(f.y);
    vec4 g = vec4(x.x + x.y, x.z + x.w, y.x + y.y, y.z + y.w);
    vec4 o = (vec4(q.x - 1.0 + x.y / g.x, q.x + 1.0 + x.w / g.y, q.y - 1.0 + y.y / g.z, q.y + 1.0 + y.w / g.w) + 0.5) / size.xxyy;
    float l = float(lod);
    return g.z * (g.x * textureLod(map, o.xz, l).rgb + g.y * textureLod(map, o.yz, l).rgb)
      + g.w * (g.x * textureLod(map, o.xw, l).rgb + g.y * textureLod(map, o.yw, l).rgb);
  }
  vec3 look(sampler2D map, vec2 uv, float texels, float blur) {
    if (blur < 0.4) return textureLod(map, uv, max(log2(texels / uDpr) - 0.25, 0.0)).rgb;
    float lod = max(log2(blur * texels * 1.6), 0.0);
    return mix(smoothed(map, uv, int(lod)), smoothed(map, uv, int(lod) + 1), fract(lod));
  }
  vec3 view(vec2 p, float photoBlur, float worldBlur) {
    vec3 seen = uPage;
    if (uPhotoLight > 0.0) {
      vec2 uv = (uEye.xy + (p - uEye.zw) / uZoom - uPhoto.xy) / uPhoto.zw;
      float texels = float(textureSize(uLow, 0).x) / (uPhoto.z * uZoom);
      vec3 face = look(uLow, uv, texels, photoBlur);
      if (uLamp.z > 0.0) {
        float lamp = uLamp.z * exp(-dot(p - uLamp.xy, p - uLamp.xy) / (uPhoto.z * uPhoto.z * 0.075));
        face = mix(face, look(uLit, uv, float(textureSize(uLit, 0).x) / (uPhoto.z * uZoom), photoBlur), lamp);
      }
      vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
      seen = mix(uPage, face, inside.x * inside.y * uPhotoLight);
    }
    if (uWorldLight > 0.0) {
      vec2 uv = (p - uWorldBox.xy) / uWorldBox.zw;
      seen = mix(seen, look(uWorld, uv, float(textureSize(uWorld, 0).x) / uWorldBox.z, worldBlur), uWorldLight);
    }
    return seen;
  }`;

const TINT = /* glsl */ `
  float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; }`;

function useScene(lite: boolean, tall: boolean, day: boolean) {
  const gl = useThree((s) => s.gl);
  const [low, lit, world] = useLoader(THREE.TextureLoader, [`/hero/portrait-${day ? "day-" : ""}${lite ? 960 : 1760}.avif`, `/hero/portrait-${day ? "day-" : ""}lit.avif`, tall ? "/hero/both-sides-tall.avif" : "/hero/both-sides.avif"]);

  const parts = useMemo(() => {
    for (const map of [low, lit, world]) {
      map.flipY = false;
      map.colorSpace = THREE.NoColorSpace;
      map.minFilter = THREE.LinearMipmapLinearFilter;
      map.anisotropy = 4;
      map.needsUpdate = true;
    }
    const uniforms = {
      uLow: { value: low },
      // The page behind it, in the colours of globals.css.
      uPage: { value: new THREE.Vector3(...(day ? [239, 240, 244] : [10, 11, 13])).divideScalar(255) },
      uLit: { value: lit },
      uWorld: { value: world },
      uPhoto: { value: new THREE.Vector4() },
      uEye: { value: new THREE.Vector4() },
      uWorldBox: { value: new THREE.Vector4() },
      uLamp: { value: new THREE.Vector3() },
      uZoom: { value: 1 },
      uPhotoLight: { value: 1 },
      uWorldLight: { value: 0 },
      uDpr: { value: 1 },
      uHeight: { value: 1 },
      uPhotoBlur: { value: 0 },
      uWorldBlur: { value: 0 },
      uCentre: { value: new THREE.Vector2() },
      uGlass: { value: 0 },
      uCoat: { value: 0 },
      uSwing: { value: 0 },
    };

    const backdrop = new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `${VIEW}${TINT}
        uniform float uHeight; uniform float uPhotoBlur; uniform float uWorldBlur;
        void main() {
          vec2 p = vec2(gl_FragCoord.x, uHeight * uDpr - gl_FragCoord.y) / uDpr;
          gl_FragColor = vec4(view(p, uPhotoBlur, uWorldBlur) + grain(gl_FragCoord.xy) / 255.0, 1.0);
        }`,
    });

    // The glass itself: whatever is behind it, in focus, bent a little towards the edge.
    const glass = new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aShape; varying vec3 vShape; varying vec2 vOff;
        uniform float uHeight;
        void main() {
          vShape = aShape;
          vec4 here = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec4 centre = projectionMatrix * modelViewMatrix * vec4(position.x - aShape.x, 0.0, position.z, 1.0);
          vOff = (here.xy / here.w - centre.xy / centre.w) * 0.5 * uHeight * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], -1.0);
          gl_Position = here;
        }`,
      fragmentShader: `${VIEW}${TINT}
        varying vec3 vShape; varying vec2 vOff;
        uniform float uHeight; uniform float uGlass;
        void main() {
          vec2 p = vec2(gl_FragCoord.x, uHeight * uDpr - gl_FragCoord.y) / uDpr;
          float edge = smoothstep(0.35, 1.0, vShape.z);
          vec2 bend = vOff * uGlass * (0.035 * edge * edge - 0.02);
          vec3 seen = view(p + bend, 0.0, 0.0);
          // Colours part slightly at the very edge, as they do in a real lens.
          float fringe = uGlass * smoothstep(0.8, 1.0, vShape.z);
          if (fringe > 0.0) {
            seen.r = mix(seen.r, view(p + bend + vOff * 0.006, 0.0, 0.0).r, fringe);
            seen.b = mix(seen.b, view(p + bend - vOff * 0.006, 0.0, 0.0).b, fringe);
          }
          seen *= 1.0 - uGlass * 0.55 * smoothstep(0.955, 1.0, vShape.z);
          gl_FragColor = vec4(seen + grain(gl_FragCoord.xy) / 255.0, 1.0);
        }`,
    });

    // The anti-reflective coating: faint violet-blue light, added on top.
    const coat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aShape; varying vec3 vShape; varying vec3 vNormalW; varying vec3 vPosW;
        void main() {
          vShape = aShape;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vec4 at = modelMatrix * vec4(position, 1.0);
          vPosW = at.xyz;
          gl_Position = projectionMatrix * viewMatrix * at;
        }`,
      fragmentShader: `${STUDIO}
        varying vec3 vShape; varying vec3 vNormalW; varying vec3 vPosW;
        uniform float uCoat; uniform float uSwing;
        void main() {
          vec3 eye = normalize(vPosW - cameraPosition);
          vec3 n = normalize(vNormalW);
          if (dot(n, eye) > 0.0) n = -n;
          vec3 r = reflect(eye, n);
          float c = cos(uSwing), s = sin(uSwing);
          r = vec3(c * r.x + s * r.z, r.y, c * r.z - s * r.x);
          float graze = pow(1.0 - abs(dot(n, eye)), 4.0);
          vec3 tint = mix(vec3(0.36, 0.32, 0.86), vec3(0.72, 0.7, 1.0), graze);
          vec3 light = studio(r, 7.0) * tint * (0.03 + 0.4 * graze);
          light = light / (1.0 + light);
          float bevel = smoothstep(0.972, 0.99, vShape.z) * 0.08;
          gl_FragColor = vec4((light + bevel) * uCoat, 1.0);
        }`,
    });

    // Whatever lies behind this plane is still hidden by the face.
    const face = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const solid = { transparent: true, clippingPlanes: [face] };
    const metal = new THREE.MeshStandardMaterial({ color: "#eceef1", metalness: 1, roughness: 0.17, envMapIntensity: 1.1, ...solid });
    const tips = new THREE.MeshStandardMaterial({ color: "#0c0d10", metalness: 0, roughness: 0.28, ...solid });
    const pads = new THREE.MeshStandardMaterial({ color: "#b9c1cc", metalness: 0, roughness: 0.12, depthWrite: false, ...solid });
    return { uniforms, face, materials: { backdrop, glass, coat, metal, tips, pads }, quad: new THREE.PlaneGeometry(2, 2), geometry: buildGlasses() };
  }, [low, lit, world, day]);

  useLayoutEffect(() => {
    const room = new THREE.Scene();
    const wall = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `${STUDIO} varying vec3 vDir; void main() { gl_FragColor = vec4(studio(normalize(vDir), 1.0), 1.0); }`,
    });
    const ball = new THREE.SphereGeometry(10, 64, 40);
    room.add(new THREE.Mesh(ball, wall));
    const pmrem = new THREE.PMREMGenerator(gl);
    const baked = pmrem.fromScene(room, 0, 0.1, 100);
    pmrem.dispose();
    wall.dispose();
    ball.dispose();
    const { materials, quad, geometry } = parts;
    for (const m of [materials.metal, materials.tips, materials.pads]) m.envMap = baked.texture;
    return () => {
      baked.dispose();
      quad.dispose();
      Object.values(materials).forEach((m) => m.dispose());
      Object.values(geometry).forEach((g) => g.dispose());
    };
  }, [gl, parts]);
  return parts;
}

function Film({ progress, photo, lite, tall, onFrame, onReady, onFail }: FilmProps) {
  // The scene of the other theme takes over once its pictures are there.
  const day = useDeferredValue(useTheme()) === "light";
  const { uniforms, face, materials, quad, geometry } = useScene(lite, tall, day);
  const { size, invalidate, gl } = useThree();
  const glasses = useRef<THREE.Group>(null);
  const live = useRef({
    p: -1,
    clock: 0,
    lean: { x: 0, y: 0, toX: 0, toY: 0 },
    lamp: { x: 0, y: 0, on: 0, toX: 0, toY: 0, toOn: 0 },
    drag: { on: false, x: 0, y: 0, yaw: 0, pitch: 0 },
    pace: { frames: 0, time: 0 },
    moving: false,
    ready: false,
  });
  const box = useRef<Box>({ x: 0, y: 0, w: 1, h: 1 });

  useEffect(() => {
    // The photo's own box, without the scroll or any transform on it.
    const img = photo.current!;
    const measure = () => {
      box.current = { x: img.offsetLeft, y: img.offsetTop, w: img.offsetWidth, h: img.offsetHeight };
      invalidate();
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(img);
    return () => watch.disconnect();
  }, [photo, invalidate, size]);

  useEffect(() => {
    const s = live.current;
    const stage = gl.domElement.closest<HTMLElement>("[data-stage]")!;
    // Further down the page the film stands still, so scrolling there draws nothing.
    const wake = () => {
      if (progress.current !== s.p) invalidate();
    };
    const move = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      if (r.bottom <= 0) return;
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (s.drag.on) {
        s.drag.yaw += (e.clientX - s.drag.x) * 0.007;
        if (e.pointerType === "mouse") s.drag.pitch = clamp(s.drag.pitch + (e.clientY - s.drag.y) * 0.004, -0.6, 0.6);
        s.drag.x = e.clientX;
        s.drag.y = e.clientY;
      }
      if (e.pointerType === "mouse") {
        s.lean.toX = x / r.width - 0.5;
        s.lean.toY = y / r.height - 0.5;
        // The first time the light comes on where the pointer is, not from the corner.
        if (s.lamp.toOn === 0) Object.assign(s.lamp, { x, y });
        Object.assign(s.lamp, { toX: x, toY: y, toOn: 1 });
      }
      invalidate();
    };
    const leave = () => {
      s.lamp.toOn = 0;
      s.lean.toX = s.lean.toY = 0;
      invalidate();
    };
    const press = (e: PointerEvent) => {
      if ((e.target as Element).closest("a, button") || e.button !== 0) return;
      s.drag = { ...s.drag, on: true, x: e.clientX, y: e.clientY };
    };
    const release = () => {
      s.drag.on = false;
      invalidate();
    };
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [gl, invalidate, progress]);

  useFrame((state, delta) => {
    const s = live.current;
    const dt = Math.min(delta, 1 / 30);
    const { width: w, height: h } = state.size;
    const goal = progress.current;
    let moving = false;
    const follow = (from: number, to: number, rate: number, near: number) => {
      if (Math.abs(to - from) < near) return to;
      moving = true;
      return from + (to - from) * (1 - Math.exp(-dt * rate));
    };

    // Smooth out wheel steps, but take a jump to another place on the page as it is.
    s.p = s.p < 0 || Math.abs(goal - s.p) > 0.5 ? goal : follow(s.p, goal, 9, 0.0002);
    s.lean.x = follow(s.lean.x, s.lean.toX, 5, 0.001);
    s.lean.y = follow(s.lean.y, s.lean.toY, 5, 0.001);
    s.lamp.x = follow(s.lamp.x, s.lamp.toX, 6, 0.5);
    s.lamp.y = follow(s.lamp.y, s.lamp.toY, 6, 0.5);
    s.lamp.on = follow(s.lamp.on, s.lamp.toOn, 3.5, 0.004);
    if (!s.drag.on) {
      s.drag.yaw = follow(s.drag.yaw, 0, 4, 0.002);
      s.drag.pitch = follow(s.drag.pitch, 0, 4, 0.002);
    }

    const frame = shot(s.p, w, h, box.current, tall);
    const { glasses: g } = frame;
    const world = worldBox(w, h, frame.look, tall);
    const u = uniforms;
    u.uDpr.value = state.viewport.dpr;
    u.uHeight.value = h;
    u.uPhoto.value.set(box.current.x, box.current.y, box.current.w, box.current.h);
    u.uEye.value.set(frame.from.x, frame.from.y, frame.at.x, frame.at.y);
    u.uZoom.value = frame.zoom;
    u.uWorldBox.value.set(world.x, world.y, world.w, world.h);
    u.uPhotoBlur.value = frame.photoBlur;
    u.uPhotoLight.value = frame.photoLight;
    u.uWorldBlur.value = frame.worldBlur;
    u.uWorldLight.value = frame.worldLight;
    u.uLamp.value.set(s.lamp.x, s.lamp.y, s.lamp.on * (1 - g.loose));
    u.uGlass.value = g.loose;
    u.uCoat.value = 0.12 + 0.88 * g.solid;
    u.uSwing.value = s.lean.x * 0.9;

    const group = glasses.current!;
    group.position.set(g.x - w / 2, h / 2 - g.y, 0);
    group.scale.setScalar(g.lens);
    group.rotation.set(g.pitch + (s.lean.y * 0.22 + s.drag.pitch) * g.loose, g.yaw + (s.lean.x * 0.34 + s.drag.yaw) * g.loose, g.roll, "YXZ");
    face.constant = g.temples * g.lens;
    const { metal, tips, pads } = materials;
    metal.opacity = tips.opacity = g.solid;
    pads.opacity = g.solid * 0.34;
    metal.envMapRotation.y = tips.envMapRotation.y = s.lean.x * 0.9;
    group.children.forEach((child) => {
      if (child.userData.solid) child.visible = g.solid > 0;
    });

    onFrame(s.p);
    s.clock += delta;
    // Judge the device on its first second of real movement, after the shaders have compiled.
    // A frame that ends a rest says nothing about speed: its time includes the rest.
    if (moving && s.moving && s.clock > 0.6 && delta < 1 && s.pace.time < 1) {
      s.pace.time += delta;
      s.pace.frames++;
      if (s.pace.time >= 1 && s.pace.frames < 22) onFail();
    }
    s.moving = moving;
    if (!s.ready) {
      s.ready = true;
      onReady();
    }
    if (moving) invalidate();
  });

  return (
    <>
      <mesh geometry={quad} material={materials.backdrop} renderOrder={0} frustumCulled={false} />
      <group ref={glasses}>
        <mesh geometry={geometry.lenses} material={materials.glass} renderOrder={1} frustumCulled={false} />
        <mesh geometry={geometry.metal} material={materials.metal} renderOrder={2} frustumCulled={false} userData={{ solid: true }} />
        <mesh geometry={geometry.tips} material={materials.tips} renderOrder={2} frustumCulled={false} userData={{ solid: true }} />
        <mesh geometry={geometry.pads} material={materials.pads} renderOrder={3} frustumCulled={false} userData={{ solid: true }} />
        <mesh geometry={geometry.lenses} material={materials.coat} renderOrder={4} frustumCulled={false} />
      </group>
    </>
  );
}

/** One world unit is one pixel of the stage, so the glasses can be laid exactly over the photo. */
function Lens() {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = 26;
    cam.position.set(0, 0, size.height / 2 / Math.tan((13 * Math.PI) / 180));
    cam.near = 10;
    cam.far = 20000;
    cam.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

export default function FilmScene(props: FilmProps) {
  return (
    <Canvas
      frameloop="demand"
      // Six million pixels are plenty. A 5K screen at full density would ask a laptop for three times that.
      dpr={[1, clamp(Math.sqrt(6e6 / (innerWidth * innerHeight)), 1, 2)]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
        gl.domElement.addEventListener("webglcontextlost", props.onFail, { once: true });
      }}
      aria-hidden
    >
      <Lens />
      <Film {...props} />
    </Canvas>
  );
}
