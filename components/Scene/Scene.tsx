"use client";

import { Suspense, useRef, useCallback, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { EffectComposer, Bloom, ChromaticAberration, Noise, Scanline } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import * as THREE from "three";
import WaveForm from "./WaveForm";
import CameraRig from "./CameraRig";
import ParticleField from "./ParticleField";

interface SceneProps {
  scrollProgress: React.MutableRefObject<number>;
  mouseNDC: React.MutableRefObject<[number, number]>;
}

function SceneContent({ scrollProgress, mouseNDC }: SceneProps) {
  const bgRef = useRef<THREE.Color>(null!);
  const fogRef = useRef<THREE.Fog>(null!);

  const colorStart = new THREE.Color("#0D0D0D");
  const colorEnd = new THREE.Color("#041A1F");

  useFrame(() => {
    if (bgRef.current && fogRef.current) {
      bgRef.current.lerpColors(colorStart, colorEnd, scrollProgress.current);
      fogRef.current.color.copy(bgRef.current);
    }
  });

  return (
    <>
      {/* Background */}
      <color ref={bgRef} attach="background" args={["#0D0D0D"]} />
      <fog ref={fogRef} attach="fog" args={["#0D0D0D", 18, 35]} />

      {/* Particles */}
      <ParticleField />
      <WaveForm mouseNDC={mouseNDC} scrollProgress={scrollProgress} />

      {/* Camera */}
      <CameraRig scrollProgress={scrollProgress} />

      {/* Post-processing */}
      <EffectComposer>
        <Bloom
          luminanceThreshold={0.35}
          luminanceSmoothing={0.8}
          intensity={1.6}
          mipmapBlur
        />
        <ChromaticAberration
          blendFunction={BlendFunction.NORMAL}
          offset={new THREE.Vector2(0.0005, 0.0005)}
          radialModulation={false}
          modulationOffset={0.5}
        />
        <Noise opacity={0.08} blendFunction={BlendFunction.OVERLAY} />
        <Scanline density={1.5} opacity={0.05} blendFunction={BlendFunction.OVERLAY} />
      </EffectComposer>
    </>
  );
}

export default function Scene({ scrollProgress, mouseNDC }: SceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 2.5, 9], fov: 60, near: 0.1, far: 100 }}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      style={{ position: "absolute", inset: 0 }}
    >
      <Suspense fallback={null}>
        <SceneContent scrollProgress={scrollProgress} mouseNDC={mouseNDC} />
      </Suspense>
    </Canvas>
  );
}
