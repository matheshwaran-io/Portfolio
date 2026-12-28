"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are changed in place, outside of rendering */

import { useThree } from "@react-three/fiber";
import { useEffect, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { clamp } from "./glasses";

/** Where a model is looked at from, and where that is heading. */
export type View = { yaw: number; tilt: number; toYaw: number; toTilt: number };

/** A soft spot of light, for a glow and what of it falls on the ground. */
export function softSpot() {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 128;
  const pen = sheet.getContext("2d")!;
  const light = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 8; i++) light.addColorStop(i / 8, `rgb(255 255 255 / ${(1 - i / 8) ** 2.6})`);
  pen.fillStyle = light;
  pen.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(sheet);
}

/** White words in the font of the page, to be laid on something and coloured there. */
export function written(text: string, [width, height]: [number, number], size: number, align: CanvasTextAlign = "left") {
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  const pen = sheet.getContext("2d")!;
  pen.font = `500 ${size}px ${getComputedStyle(document.body).fontFamily}`;
  pen.fillStyle = "#fff";
  pen.textAlign = align;
  pen.textBaseline = "middle";
  pen.fillText(text, align === "center" ? width / 2 : 0, height * 0.52);
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** Something to be reflected, a word when the model can be shown, and another one if the browser takes it away. */
export function useRoom(brightness: number, onReady: () => void, onFail: () => void) {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl);
    const room = maker.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = room.texture;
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
    scene.environmentIntensity = brightness;
    invalidate();
  }, [scene, brightness, invalidate]);
}

/** Dragging turns the model. A finger that moves up or down scrolls the page instead. */
export function useTurning(view: RefObject<View>, yaw: [number, number], tilt: [number, number], box?: RefObject<HTMLElement | null>) {
  const { gl, invalidate } = useThree();
  const [left, right] = yaw;
  const [low, high] = tilt;
  useEffect(() => {
    const el = box?.current ?? gl.domElement;
    let from: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      from = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!from || (e.pointerType === "mouse" && !e.buttons)) return;
      const to = view.current;
      to.toYaw = clamp(to.toYaw + (e.clientX - from.x) * 0.006, left, right);
      if (e.pointerType === "mouse") to.toTilt = clamp(to.toTilt + (e.clientY - from.y) * 0.004, low, high);
      from = { x: e.clientX, y: e.clientY };
      invalidate();
    };
    const up = () => {
      from = null;
    };
    el.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [gl, view, box, left, right, low, high, invalidate]);
}

/** One step closer to where the view is heading. Says whether it is still on its way. */
export function turn(view: View, pace: number) {
  view.yaw += (view.toYaw - view.yaw) * pace;
  view.tilt += (view.toTilt - view.tilt) * pace;
  return Math.abs(view.toYaw - view.yaw) + Math.abs(view.toTilt - view.tilt) > 0.0005;
}

/** Puts the camera just far enough away for every corner to be in the picture. `middle` is the height it looks at. */
export function stand(camera: THREE.Camera, { yaw, tilt }: View, corners: THREE.Vector3[], middle: number) {
  const lens = camera as THREE.PerspectiveCamera;
  const half = Math.tan(THREE.MathUtils.degToRad(lens.fov / 2));
  const back = new THREE.Vector3(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const over = back.clone().cross(right);
  const spot = new THREE.Vector3();
  let away = 0;
  for (const corner of corners) {
    spot.set(corner.x, corner.y - middle, corner.z);
    away = Math.max(away, spot.dot(back) + Math.abs(spot.dot(right)) / (half * lens.aspect), spot.dot(back) + Math.abs(spot.dot(over)) / half);
  }
  lens.position.copy(back).multiplyScalar(away * 1.02);
  lens.position.y += middle;
  lens.lookAt(0, middle, 0);
  lens.updateMatrixWorld();
}
