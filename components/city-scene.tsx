"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are changed in place on every frame, outside of rendering */

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Year } from "@/lib/contributions";
import { clamp } from "@/lib/glasses";

type CityProps = Year & {
  /** The towers rise once the city can be seen. */
  grow: boolean;
  /** Which day is pointed at, counted from the first. */
  onDay: (day: number | null) => void;
  onReady: () => void;
  onFail: () => void;
};

/** Four windows to a floor, one on each side. */
const SIDES = 4;
const FLOOR = 0.6;
const WIDE = 0.78;
const TILE = new THREE.Color("#23272e");
const COAT = new THREE.Color("#a19eff");
const LIGHT = new THREE.Color("#f3f4f6");
const months = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" });

/** Where everything stands: a tile for each day, a floor for every four contributions, a window for each one. */
function plan({ from, counts }: Year, weeks: number) {
  const first = new Date(from).getUTCDay();
  const start = Math.ceil((first + counts.length) / 7) - weeks;
  const days: { day: number; x: number; z: number }[] = [];
  const floors: { day: number; x: number; y: number; z: number; late: number }[] = [];
  const windows: { day: number; x: number; y: number; z: number; turn: number; late: number }[] = [];
  const names: { text: string; x: number }[] = [];
  counts.forEach((count, day) => {
    const week = Math.floor((first + day) / 7) - start;
    if (week < 0) return;
    const x = week - (weeks - 1) / 2;
    const z = ((first + day) % 7) - 3;
    days.push({ day, x, z });
    const date = new Date(Date.parse(from) + day * 864e5);
    // A month is named where it begins, unless that is the very edge.
    if (date.getUTCDate() === 1 && week < weeks - 1) names.push({ text: months.format(date), x });
    for (let floor = 0; floor * SIDES < count; floor++) {
      const y = 0.1 + (floor + 0.5) * FLOOR;
      const late = (0.9 * week) / weeks + floor * 0.06;
      floors.push({ day, x, y, z, late });
      for (let side = 0; side < Math.min(SIDES, count - floor * SIDES); side++) {
        // The front first, then round the corner that shows.
        const turn = [0, 1, 3, 2][side] * (Math.PI / 2);
        const out = WIDE / 2 + 0.006;
        windows.push({ day, x: x + Math.sin(turn) * out, y, z: z + Math.cos(turn) * out, turn, late: late + 0.45 });
      }
    }
  });
  return { days, floors, windows, names };
}

/** A soft spot of light, for the glow of the windows and what of it falls on the ground. */
function softSpot() {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 128;
  const pen = sheet.getContext("2d")!;
  const light = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 8; i++) light.addColorStop(i / 8, `rgb(255 255 255 / ${(1 - i / 8) ** 2.6})`);
  pen.fillStyle = light;
  pen.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(sheet);
}

function Months({ names }: { names: { text: string; x: number }[] }) {
  const made = useMemo(
    () =>
      names.map(({ text, x }) => {
        const sheet = document.createElement("canvas");
        sheet.width = 256;
        sheet.height = 96;
        const pen = sheet.getContext("2d")!;
        pen.font = `500 64px ${getComputedStyle(document.body).fontFamily}`;
        pen.fillStyle = "#9aa1ab";
        pen.textBaseline = "middle";
        pen.fillText(text, 0, 50);
        const map = new THREE.CanvasTexture(sheet);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 8;
        return { x, map };
      }),
    [names],
  );
  useEffect(() => () => made.forEach(({ map }) => map.dispose()), [made]);
  return made.map(({ x, map }) => (
    <mesh key={x} position={[x + 1.6, 0.03, 4.9]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[4, 1.5]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} />
    </mesh>
  ));
}

function Scene({ from, counts, grow, onDay, onReady, onFail }: CityProps) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const still = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  // Half a year is as much as a phone can show in a size that can be read.
  const weeks = size.width < 560 ? 27 : 53;
  const { days, floors, windows, names } = useMemo(() => plan({ from, counts }, weeks), [from, counts, weeks]);
  const tiles = useRef<THREE.InstancedMesh>(null);
  const stone = useRef<THREE.InstancedMesh>(null);
  const glass = useRef<THREE.InstancedMesh>(null);
  const glow = useRef<THREE.InstancedMesh>(null);
  const pool = useRef<THREE.InstancedMesh>(null);
  const lit = useMemo(() => days.filter(({ day }) => counts[day]), [days, counts]);
  const spotLight = useMemo(() => softSpot(), []);
  const tallest = Math.ceil(Math.max(...counts) / SIDES) * FLOOR;
  const block = useMemo(() => new RoundedBoxGeometry(WIDE, FLOOR * 0.97, WIDE, 2, 0.03), []);
  const slab = useMemo(() => new RoundedBoxGeometry(weeks + 1, 0.7, 8, 4, 0.16), [weeks]);
  const view = useRef({ yaw: still ? 0.55 : 1, tilt: 0.5, toYaw: 0.55, toTilt: 0.5, age: still ? 99 : 0 });

  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl);
    const room = maker.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = room.texture;
    scene.environmentIntensity = 0.45;
    maker.dispose();
    invalidate();
    onReady();
    const lost = () => onFail();
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      gl.domElement.removeEventListener("webglcontextlost", lost);
      room.dispose();
    };
  }, [gl, scene, invalidate, onReady, onFail]);

  useEffect(() => {
    const box = gl.domElement;
    let from: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      from = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!from || (e.pointerType === "mouse" && !e.buttons)) return;
      const to = view.current;
      to.toYaw = clamp(to.toYaw + (e.clientX - from.x) * 0.006, -1.45, 1.45);
      // A finger that moves up or down scrolls the page.
      if (e.pointerType === "mouse") to.toTilt = clamp(to.toTilt + (e.clientY - from.y) * 0.004, 0.22, 1.2);
      from = { x: e.clientX, y: e.clientY };
      invalidate();
    };
    const up = () => {
      from = null;
    };
    box.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      box.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [gl, invalidate]);

  const shade = new THREE.Color();
  const paint = (picked: number | null) => {
    days.forEach(({ day }, i) => tiles.current!.setColorAt(i, day === picked ? COAT : TILE));
    // No two windows are equally bright.
    windows.forEach(({ day }, i) => glass.current!.setColorAt(i, day === picked ? COAT : shade.copy(LIGHT).multiplyScalar(0.62 + 0.38 * ((i * 0.618) % 1))));
    tiles.current!.instanceColor!.needsUpdate = true;
    if (glass.current!.instanceColor) glass.current!.instanceColor.needsUpdate = true;
    invalidate();
  };
  useLayoutEffect(() => {
    const at = new THREE.Matrix4();
    days.forEach(({ x, z }, i) => tiles.current!.setMatrixAt(i, at.makeTranslation(x, 0.03, z)));
    tiles.current!.instanceMatrix.needsUpdate = true;
    paint(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `paint` only reads what is listed
  }, [days, windows]);

  const point = (list: { day: number }[]) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    // While it is being turned, nothing is being read.
    if (e.instanceId === undefined || e.buttons || e.delta > 6) return;
    onDay(list[e.instanceId].day);
    paint(list[e.instanceId].day);
  };
  const leave = (e: ThreeEvent<PointerEvent>) => {
    // A finger is always lifted: the day it tapped stays.
    if (e.pointerType === "touch") return;
    onDay(null);
    paint(null);
  };

  useFrame((_, step) => {
    const now = view.current;
    const pace = still ? 1 : 1 - Math.exp(-Math.min(step, 0.05) * 5);
    if (grow) {
      now.age += Math.min(step, 0.05);
      now.yaw += (now.toYaw - now.yaw) * pace;
      now.tilt += (now.toTilt - now.tilt) * pace;
    }

    const at = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const spot = new THREE.Vector3();
    const big = new THREE.Vector3();

    // Just far enough away for every corner of the slab, and the tallest tower, to be in the picture.
    const lens = camera as THREE.PerspectiveCamera;
    const half = Math.tan(THREE.MathUtils.degToRad(lens.fov / 2));
    const middle = tallest * 0.3;
    const back = new THREE.Vector3(Math.sin(now.yaw) * Math.cos(now.tilt), Math.sin(now.tilt), Math.cos(now.yaw) * Math.cos(now.tilt));
    const right = new THREE.Vector3(Math.cos(now.yaw), 0, -Math.sin(now.yaw));
    const over = back.clone().cross(right);
    let away = 0;
    for (const x of [-weeks / 2 - 0.7, weeks / 2 + 0.7])
      for (const z of [-4.2, 5.8])
        for (const y of [-0.7, tallest]) {
          spot.set(x, y - middle, z);
          away = Math.max(away, spot.dot(back) + Math.abs(spot.dot(right)) / (half * lens.aspect), spot.dot(back) + Math.abs(spot.dot(over)) / half);
        }
    lens.position.copy(back).multiplyScalar(away * 1.02).add(spot.set(0, middle, 0));
    lens.lookAt(0, middle, 0);

    const rise = (late: number) => 1 - (1 - clamp((now.age - late) / 0.7)) ** 3;
    floors.forEach(({ x, y, z, late }, i) => {
      const k = Math.max(rise(late), 0.0001);
      stone.current!.setMatrixAt(i, at.compose(spot.set(x, y - (1 - k) * FLOOR, z), turn.identity(), big.set(k, k, k)));
    });
    windows.forEach(({ x, y, z, turn: way, late }, i) => {
      const k = Math.max(rise(late), 0.0001);
      turn.setFromAxisAngle(up, way);
      glass.current!.setMatrixAt(i, at.compose(spot.set(x, y, z), turn, big.set(k, k, k)));
      glow.current!.setMatrixAt(i, at.compose(spot.set(x + Math.sin(way) * 0.04, y, z + Math.cos(way) * 0.04), turn, big.set(k, k, k)));
    });
    turn.setFromAxisAngle(spot.set(1, 0, 0), -Math.PI / 2);
    lit.forEach(({ day, x, z }, i) => {
      const k = Math.max(rise((0.9 * (x + weeks / 2)) / weeks + 0.5), 0.0001) * (2.2 + 0.35 * Math.sqrt(counts[day]));
      pool.current!.setMatrixAt(i, at.compose(spot.set(x, 0.075, z), turn, big.set(k, k, 1)));
    });
    glow.current!.instanceMatrix.needsUpdate = true;
    pool.current!.instanceMatrix.needsUpdate = true;
    stone.current!.instanceMatrix.needsUpdate = true;
    glass.current!.instanceMatrix.needsUpdate = true;
    if (grow && (now.age < 3 || Math.abs(now.toYaw - now.yaw) + Math.abs(now.toTilt - now.tilt) > 0.0005)) invalidate();
  });
  useEffect(() => invalidate(), [grow, size, invalidate]);

  return (
    <>
      <directionalLight
        position={[-14, 22, 16]}
        intensity={2.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-weeks / 2 - 4}
        shadow-camera-right={weeks / 2 + 4}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[10, 16, -24]} intensity={0.28} color="#a19eff" />
      <mesh geometry={slab} position-y={-0.36} receiveShadow>
        <meshStandardMaterial color="#191b20" roughness={0.6} metalness={0.4} />
      </mesh>
      <instancedMesh key={`tiles ${days.length}`} ref={tiles} args={[undefined, undefined, days.length]} receiveShadow frustumCulled={false} onPointerMove={point(days)} onClick={point(days)} onPointerOut={leave}>
        <boxGeometry args={[0.86, 0.06, 0.86]} />
        <meshStandardMaterial roughness={0.8} metalness={0} />
      </instancedMesh>
      <instancedMesh key={`stone ${floors.length}`} ref={stone} args={[block, undefined, floors.length]} castShadow receiveShadow frustumCulled={false} onPointerMove={point(floors)} onClick={point(floors)} onPointerOut={leave}>
        <meshStandardMaterial color="#5d6470" roughness={0.45} metalness={0.55} />
      </instancedMesh>
      <instancedMesh key={`glass ${windows.length}`} ref={glass} args={[undefined, undefined, windows.length]} frustumCulled={false} raycast={() => null}>
        <planeGeometry args={[WIDE * 0.7, FLOOR * 0.34]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh key={`glow ${windows.length}`} ref={glow} args={[undefined, undefined, windows.length]} frustumCulled={false} raycast={() => null}>
        <planeGeometry args={[WIDE * 2.1, FLOOR * 1.9]} />
        <meshBasicMaterial map={spotLight} color="#aeb6ff" transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      <instancedMesh key={`pool ${lit.length}`} ref={pool} args={[undefined, undefined, lit.length]} frustumCulled={false} raycast={() => null}>
        <planeGeometry />
        <meshBasicMaterial map={spotLight} color="#c9ced5" transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      <Months names={names} />
    </>
  );
}

export default function CityScene(props: CityProps) {
  return (
    <Canvas frameloop="demand" shadows dpr={[1, 2]} camera={{ fov: 20, near: 1, far: 400 }} gl={{ antialias: true, alpha: true }}>
      <Scene {...props} />
    </Canvas>
  );
}
