"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { System } from "@/lib/architecture";
import { clamp } from "@/lib/glasses";
import { softSpot, stand, turn, useRoom, useTurning, written } from "@/lib/scene";
import { useTheme } from "@/lib/theme";

type SceneProps = {
  layers: System["layers"];
  /** The parts one request goes through, in order. */
  route: string[];
  /** How far along the route it is. */
  step: number;
  /** The part pointed at. */
  near: string | null;
  /** Holds a button for every part, marked with `data-part`. They are kept on top of the blocks. */
  stage: RefObject<HTMLElement | null>;
  onReady: () => void;
  onFail: () => void;
};

/** Each layer is a plate, a step lower than the one behind it. On it stand its parts. */
const WIDE = 13;
const DEEP = 2.7;
const EVERY = 3.15;
const DROP = 0.62;
const BLOCK = { x: 3.5, y: 0.52, z: 1.5 };
const LOOK = {
  dark: { plate: "#17191e", metal: 0.45, block: "#2b3038", blockMetal: 0.6, on: "#4c48e0", text: "#f3f4f6", names: "#9aa1ab", line: "#a19eff", light: "#c9c7ff", glow: "#7d79ff", room: 0.5, sun: 2.2 },
  light: { plate: "#d9dde6", metal: 0, block: "#ffffff", blockMetal: 0, on: "#322ebd", text: "#0f1115", names: "#59616c", line: "#4440d8", light: "#4440d8", glow: "#7d79ff", room: 0.72, sun: 1.9 },
};

type Place = { part: string; x: number; y: number; z: number; row: number };

const plan = (layers: System["layers"]): Place[] =>
  layers.flatMap(({ parts }, row) =>
    parts.map((part, i) => ({ part, row, x: ((i + 0.5) / parts.length - 0.5) * WIDE, y: ((layers.length - 1) / 2 - row) * DROP, z: (row - (layers.length - 1) / 2) * EVERY })),
  );

/** Leaves a block on the side that faces the next one, and comes in on the side that faces the last. */
function leg(a: Place, b: Place) {
  const down = Math.sign(b.row - a.row);
  const over = down ? 0 : Math.sign(b.x - a.x);
  const edge = (at: Place, side: number) => new THREE.Vector3(at.x + side * over * (BLOCK.x / 2), at.y + BLOCK.y * 0.9, at.z + side * down * (BLOCK.z / 2) - 0.25);
  const high = down ? 0.35 + 0.62 * Math.abs(b.row - a.row) ** 1.35 : 0.9;
  const from = edge(a, 1);
  const to = edge(b, -1);
  const out = new THREE.Vector3(over * 0.1, high, down * 0.9);
  return new THREE.CubicBezierCurve3(from, from.clone().add(out), to.clone().add(out.clone().setX(-out.x).setZ(-out.z)), to);
}

function Scene({ layers, route, step, near, stage, onReady, onFail }: SceneProps) {
  const { camera, size, invalidate } = useThree();
  const look = LOOK[useTheme()];
  const still = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const places = useMemo(() => plan(layers), [layers]);
  const made = useMemo(
    () => ({
      plate: new RoundedBoxGeometry(WIDE + 0.7, 0.3, DEEP, 4, 0.1),
      block: new RoundedBoxGeometry(BLOCK.x, BLOCK.y, BLOCK.z, 5, 0.09),
      spot: softSpot(),
      parts: places.map(({ part }) => written(part, [896, 256], 118, "center")),
      names: layers.map(({ name }) => written(name, [1024, 128], 84)),
    }),
    [places, layers],
  );
  const legs = useMemo(() => {
    const at = (part: string) => places.find((place) => place.part === part)!;
    return route.slice(1).map((part, i) => {
      const curve = leg(at(route[i]), at(part));
      return { curve, thin: new THREE.TubeGeometry(curve, 64, 0.016, 6), lit: new THREE.TubeGeometry(curve, 64, 0.042, 8) };
    });
  }, [places, route]);
  useEffect(
    () => () =>
      legs.forEach(({ thin, lit }) => {
        thin.dispose();
        lit.dispose();
      }),
    [legs],
  );

  const blocks = useRef<(THREE.Group | null)[]>([]);
  const head = useRef<THREE.Group>(null);
  const view = useRef({ yaw: still ? -0.36 : -0.8, tilt: still ? 0.72 : 0.5, toYaw: -0.36, toTilt: 0.72 });
  /** Where the light is on its way: 1.5 is halfway along the second leg. Starts anew with every route. */
  const way = useRef({ route, at: 0 });
  const colors = useMemo(
    () => ({ block: new THREE.Color(look.block), on: new THREE.Color(look.on), text: new THREE.Color(look.text), white: new THREE.Color("#fff") }),
    [look],
  );

  useRoom(look.room, onReady, onFail);
  useTurning(view, [-0.95, 0.95], [0.42, 1.25], stage);
  const corners = useMemo(() => {
    const { y, z } = places[0];
    return [-WIDE / 2 - 0.8, WIDE / 2 + 0.8].flatMap((x) => [
      new THREE.Vector3(x, y + 1.1, z - DEEP / 2),
      new THREE.Vector3(x, -y - 0.35, -z + DEEP / 2),
      new THREE.Vector3(x, -y + 0.8, -z + DEEP / 2),
    ]);
  }, [places]);

  useEffect(() => invalidate(), [route, step, near, look, size, invalidate]);
  useEffect(() => {
    const el = stage.current!;
    return () => el.querySelectorAll("[data-part]").forEach((button) => button.removeAttribute("style"));
  }, [stage]);

  useFrame((_, time) => {
    const span = Math.min(time, 0.05);
    const pace = still ? 1 : 1 - Math.exp(-span * 7);
    const now = way.current;
    if (now.route !== route) Object.assign(now, { route, at: 0 });
    const far = step - now.at;
    // About a second for each leg, faster when several lie ahead.
    now.at = still ? step : now.at + Math.sign(far) * Math.min(Math.abs(far), span * 1.15 * Math.max(1, Math.abs(far)));
    let moving = now.at !== step;
    moving = turn(view.current, still ? 1 : 1 - Math.exp(-span * 4)) || moving;
    stand(camera, view.current, corners, 0);

    legs.forEach(({ lit }, i) => lit.setDrawRange(0, Math.round(clamp(now.at - i) * 64) * 8 * 6));
    const last = Math.min(Math.floor(now.at), legs.length - 1);
    const travelling = now.at % 1 > 0;
    head.current!.visible = travelling;
    if (travelling) head.current!.position.copy(legs[last].curve.getPoint(now.at - last));

    const corner = new THREE.Vector3();
    places.forEach(({ part, x, y, z }, i) => {
      const block = blocks.current[i]!;
      const here = !travelling && route[Math.round(now.at)] === part;
      const lift = y + BLOCK.y / 2 + 0.15 + (here ? 0.24 : 0) + (near === part ? 0.12 : 0);
      block.position.y += (lift - block.position.y) * pace;
      const [body, label] = block.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[];
      body.material.color.lerp(here ? colors.on : colors.block, pace);
      label.material.color.lerp(here ? colors.white : colors.text, pace);
      if (Math.abs(lift - block.position.y) > 0.002) moving = true;

      // The button for this part lies exactly over the block, wherever the model is turned.
      const box = [Infinity, Infinity, -Infinity, -Infinity];
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          for (const sz of [-1, 1]) {
            corner.set(x + (sx * BLOCK.x) / 2, block.position.y + (sy * BLOCK.y) / 2, z - 0.25 + (sz * BLOCK.z) / 2).project(camera);
            const left = ((corner.x + 1) / 2) * size.width;
            const top = ((1 - corner.y) / 2) * size.height;
            box[0] = Math.min(box[0], left);
            box[1] = Math.min(box[1], top);
            box[2] = Math.max(box[2], left);
            box[3] = Math.max(box[3], top);
          }
      const button = stage.current?.querySelector<HTMLElement>(`[data-part="${part}"]`);
      if (button) button.style.cssText = `left:${box[0]}px;top:${box[1]}px;width:${box[2] - box[0]}px;height:${box[3] - box[1]}px`;
    });
    if (moving) invalidate();
  });

  return (
    <>
      <directionalLight
        position={[-7, 13, 5]}
        intensity={look.sun}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-radius={6}
      />
      {layers.map(({ name }, row) => {
        const { y, z } = places.find((place) => place.row === row)!;
        return (
          <group key={name} position={[0, y, z]}>
            <mesh geometry={made.plate} castShadow receiveShadow>
              <meshStandardMaterial color={look.plate} roughness={0.42} metalness={look.metal} />
            </mesh>
            <mesh position={[-WIDE / 2 + 2.05, 0.156, DEEP / 2 - 0.37]} rotation-x={-Math.PI / 2}>
              <planeGeometry args={[4, 0.5]} />
              <meshBasicMaterial map={made.names[row]} color={look.names} transparent depthWrite={false} />
            </mesh>
          </group>
        );
      })}
      {places.map(({ part, x, y, z }, i) => (
        <group
          key={part}
          ref={(group) => {
            blocks.current[i] = group;
          }}
          position={[x, y + BLOCK.y / 2 + 0.15, z - 0.25]}
        >
          <mesh geometry={made.block} castShadow receiveShadow>
            <meshStandardMaterial color={look.block} roughness={0.34} metalness={look.blockMetal} />
          </mesh>
          <mesh position-y={BLOCK.y / 2 + 0.004} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[BLOCK.x, 1]} />
            <meshBasicMaterial map={made.parts[i]} color={look.text} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {legs.map(({ thin, lit }, i) => (
        <group key={`${route[i]} ${i}`}>
          <mesh geometry={thin}>
            <meshBasicMaterial color={look.line} transparent opacity={0.5} />
          </mesh>
          <mesh geometry={lit}>
            <meshBasicMaterial color={look.light} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <group ref={head}>
        <mesh>
          <sphereGeometry args={[0.1, 24, 16]} />
          <meshBasicMaterial color={look.light} toneMapped={false} />
        </mesh>
        {/* Laid over, not added: added light on a see-through canvas turns out differently from screen to screen. */}
        <sprite scale={2.2}>
          <spriteMaterial map={made.spot} color={look.glow} opacity={0.75} depthWrite={false} toneMapped={false} />
        </sprite>
        <pointLight color={look.glow} intensity={14} distance={5} position-y={0.4} />
      </group>
    </>
  );
}

export default function SystemScene(props: SceneProps) {
  return (
    <Canvas frameloop="demand" shadows dpr={[1, 2]} camera={{ fov: 20, near: 1, far: 200 }} gl={{ antialias: true, alpha: true }} aria-hidden>
      <Scene {...props} />
    </Canvas>
  );
}
