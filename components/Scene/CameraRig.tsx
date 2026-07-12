"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface CameraRigProps {
  scrollProgress: React.MutableRefObject<number>;
}

/* ─── Camera path: 3 keyframe positions ─── */
const HERO_POS    = new THREE.Vector3(0, 2.5, 9);
const DIVE_MID    = new THREE.Vector3(0, 0.5, 3.5);
const INNER_POS   = new THREE.Vector3(0, -0.8, 0.4);

const HERO_TARGET   = new THREE.Vector3(0, 0.8, 0);
const DIVE_TARGET   = new THREE.Vector3(0, 0.2, 0);
const INNER_TARGET  = new THREE.Vector3(0, -0.2, 0);

function lerpVec3(out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, t: number) {
  out.lerpVectors(a, b, t);
}

export default function CameraRig({ scrollProgress }: CameraRigProps) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3().copy(HERO_POS));
  const targetLook = useRef(new THREE.Vector3().copy(HERO_TARGET));

  useFrame(() => {
    const t = scrollProgress.current; // 0 → 1

    let desiredPos   = new THREE.Vector3();
    let desiredLook  = new THREE.Vector3();

    if (t <= 0.3) {
      // Hero view (0 → 30%)
      const p = t / 0.3;
      lerpVec3(desiredPos,  HERO_POS,  DIVE_MID,    p * 0.15); // slight pull
      lerpVec3(desiredLook, HERO_TARGET, DIVE_TARGET, p * 0.15);
    } else if (t <= 0.7) {
      // Dive phase (30% → 70%)
      const p = (t - 0.3) / 0.4;
      const eased = p < 0.5
        ? 4 * p * p * p
        : 1 - Math.pow(-2 * p + 2, 3) / 2; // cubic ease in-out
      lerpVec3(desiredPos,  HERO_POS,  INNER_POS,  eased);
      lerpVec3(desiredLook, HERO_TARGET, INNER_TARGET, eased);
    } else {
      // Inner core (70% → 100%)
      desiredPos.copy(INNER_POS);
      desiredLook.copy(INNER_TARGET);
    }

    // Smooth camera lerp (lag feel = weightless drift)
    targetPos.current.lerp(desiredPos, 0.045);
    targetLook.current.lerp(desiredLook, 0.06);

    camera.position.copy(targetPos.current);
    camera.lookAt(targetLook.current);
  });

  return null;
}
