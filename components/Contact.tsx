'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { useMagneticButton } from '@/lib/useMagneticButton';

export default function Contact() {
  const containerRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const successPanelRef = useRef<HTMLDivElement>(null);
  const magnetic = useMagneticButton();
  const syncMeterFillRef = useRef<HTMLDivElement>(null);
  const syncMeterReadoutRef = useRef<HTMLDivElement>(null);
  const robotHudReadoutRef = useRef<HTMLDivElement>(null);

  const [projectType, setProjectType] = useState('');
  const [budget, setBudget] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Form Sync computation
  const calculateFormSync = () => {
    if (!formRef.current) return;
    const nameVal = (formRef.current.querySelector('#formName') as HTMLInputElement)?.value.trim();
    const emailVal = (formRef.current.querySelector('#formEmail') as HTMLInputElement)?.value.trim();
    const messageVal = (formRef.current.querySelector('#formMessage') as HTMLTextAreaElement)?.value.trim();

    let filledCount = 0;
    if (nameVal) filledCount++;
    if (emailVal) filledCount++;
    if (projectType) filledCount++;
    if (budget) filledCount++;
    if (messageVal) filledCount++;

    const targetPercent = filledCount * 20;

    const currentObj = { value: parseFloat(syncMeterReadoutRef.current?.textContent?.match(/\d+/)?.[0] || '0') };
    gsap.to(currentObj, {
      value: targetPercent,
      duration: 0.6,
      ease: 'power2.out',
      onUpdate: () => {
        if (syncMeterReadoutRef.current) {
          syncMeterReadoutRef.current.textContent = `SYNC: ${String(Math.round(currentObj.value)).padStart(2, '0')}%`;
        }
      }
    });

    if (syncMeterFillRef.current) {
      gsap.to(syncMeterFillRef.current, {
        height: `${targetPercent}%`,
        duration: 0.6,
        ease: 'power2.out'
      });
    }

    // Set particle density based on progress if variables are set
    const particles = (window as any).sentinelParticles;
    if (particles) {
      const visibleCount = 10 + Math.floor(targetPercent * 0.65);
      particles.cyan.geometry.setDrawRange(0, visibleCount);
      particles.orange.geometry.setDrawRange(0, visibleCount);

      gsap.to(particles.cyan.material, {
        opacity: 0.3 + (targetPercent / 100) * 0.6,
        duration: 0.5
      });
      gsap.to(particles.orange.material, {
        opacity: 0.3 + (targetPercent / 100) * 0.6,
        duration: 0.5
      });

      if ((window as any).hexMat) {
        gsap.to((window as any).hexMat, {
          opacity: 0.15 + (targetPercent / 100) * 0.65,
          duration: 0.5
        });
      }
    }

    if (robotHudReadoutRef.current) {
      if (targetPercent === 100) {
        robotHudReadoutRef.current.textContent = '// PROTOCOL: DISPENSING_CONNECTION';
        robotHudReadoutRef.current.style.color = '#ffb900';
      } else if (targetPercent > 0) {
        robotHudReadoutRef.current.textContent = `// CORE_RESPONSE: SYNCING_${targetPercent}%`;
        robotHudReadoutRef.current.style.color = '';
      } else {
        robotHudReadoutRef.current.textContent = '// CORE_RESPONSE: STABLE';
        robotHudReadoutRef.current.style.color = '';
      }
    }
  };

  // Recalculate sync whenever selected chips change
  useEffect(() => {
    calculateFormSync();
  }, [projectType, budget]);

  // Three.js mecha sentinel core initialization
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth || 300;
    const h = container.clientHeight || 200;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0, -0.4, 8.5);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // PMREM Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    const panel1Geo = new THREE.BoxGeometry(4, 8, 0.5);
    const panel1Mat = new THREE.MeshBasicMaterial({ color: 0x4b5320, side: THREE.DoubleSide });
    const panel1 = new THREE.Mesh(panel1Geo, panel1Mat);
    panel1.position.set(5, 2, 5);
    panel1.rotation.y = -Math.PI / 4;
    envScene.add(panel1);

    const panel2Geo = new THREE.BoxGeometry(4, 8, 0.5);
    const panel2Mat = new THREE.MeshBasicMaterial({ color: 0xffb900, side: THREE.DoubleSide });
    const panel2 = new THREE.Mesh(panel2Geo, panel2Mat);
    panel2.position.set(-5, 2, 5);
    panel2.rotation.y = Math.PI / 4;
    envScene.add(panel2);

    const panel3Geo = new THREE.BoxGeometry(6, 6, 0.5);
    const panel3Mat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide });
    const panel3 = new THREE.Mesh(panel3Geo, panel3Mat);
    panel3.position.set(0, 6, -5);
    envScene.add(panel3);

    const envRenderTarget = pmremGenerator.fromScene(envScene);
    scene.environment = envRenderTarget.texture;

    // Lights
    const ambientLight = new THREE.AmbientLight(0x0a0c10, 1.2);
    scene.add(ambientLight);

    const spotLight = new THREE.SpotLight(0xffffff, 2.2);
    spotLight.position.set(2, 6, 6);
    spotLight.angle = Math.PI / 4;
    spotLight.penumbra = 0.6;
    spotLight.castShadow = true;
    scene.add(spotLight);

    const mouseSpotlight = new THREE.PointLight(0xffffff, 3.5, 12);
    mouseSpotlight.position.set(0, 0, 4);
    scene.add(mouseSpotlight);

    const chestLight = new THREE.PointLight(0x00f0ff, 2.5, 8);
    chestLight.position.set(0, -1.2, 0.95);
    chestLight.castShadow = true;
    scene.add(chestLight);

    const neckRimLight = new THREE.PointLight(0x00f0ff, 3.5, 6);
    neckRimLight.position.set(0, -0.6, -1.3);
    neckRimLight.castShadow = true;
    scene.add(neckRimLight);

    // Mecha Core
    const sentinelHead = new THREE.Group();
    sentinelHead.scale.set(1.2, 1.2, 1.2);
    scene.add(sentinelHead);

    const primaryArmorMat = new THREE.MeshPhysicalMaterial({
      color: 0xc0c0c0,
      metalness: 1.0,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      flatShading: true
    });

    const mechanicsMat = new THREE.MeshPhysicalMaterial({
      color: 0x8c6239,
      metalness: 1.0,
      roughness: 0.1,
      clearcoat: 0.4,
      clearcoatRoughness: 0.15
    });

    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00f0ff,
      emissiveIntensity: 3.5
    });

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00f0ff,
      emissiveIntensity: 3.0
    });

    (window as any).sentinelEyeMat = eyeMat;
    (window as any).sentinelCoreMat = coreMat;
    (window as any).sentinelChestLight = chestLight;

    // Skull core base
    const skullGeo = new THREE.BoxGeometry(1.1, 1.3, 1.1);
    const skullMesh = new THREE.Mesh(skullGeo, primaryArmorMat);
    skullMesh.position.set(0, 0.6, 0);
    sentinelHead.add(skullMesh);

    // Forehead armor
    const plateGeo = new THREE.BoxGeometry(1.2, 0.45, 0.4);
    const plateMesh = new THREE.Mesh(plateGeo, primaryArmorMat);
    plateMesh.position.set(0, 1.0, 0.45);
    sentinelHead.add(plateMesh);

    // Cyber Jaw
    const jawGeo = new THREE.ConeGeometry(0.45, 0.8, 4);
    const jawMesh = new THREE.Mesh(jawGeo, mechanicsMat);
    jawMesh.rotation.x = Math.PI;
    jawMesh.rotation.y = Math.PI / 4;
    jawMesh.position.set(0, -0.15, 0.2);
    jawMesh.scale.set(1, 1, 0.7);
    sentinelHead.add(jawMesh);

    // Slit Eyes
    const eyeGeo = new THREE.SphereGeometry(0.08, 12, 12);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.28, 0.7, 0.56);
    leftEye.scale.set(1.4, 0.6, 1.0);
    sentinelHead.add(leftEye);

    const rightEye = leftEye.clone();
    rightEye.position.x = 0.28;
    sentinelHead.add(rightEye);

    // Antennas
    const leftEarGeo = new THREE.CylinderGeometry(0.1, 0.15, 0.3, 8);
    const leftEar = new THREE.Mesh(leftEarGeo, mechanicsMat);
    leftEar.rotation.z = Math.PI / 2;
    leftEar.position.set(-0.6, 0.7, 0);
    sentinelHead.add(leftEar);

    const leftAntennaGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.8, 4);
    const leftAntenna = new THREE.Mesh(leftAntennaGeo, mechanicsMat);
    leftAntenna.position.set(-0.65, 1.2, 0);
    leftAntenna.rotation.z = -0.15;
    sentinelHead.add(leftAntenna);

    const rightEar = leftEar.clone();
    rightEar.position.x = 0.6;
    rightEar.rotation.z = -Math.PI / 2;
    sentinelHead.add(rightEar);

    const rightAntenna = leftAntenna.clone();
    rightAntenna.position.x = 0.65;
    rightAntenna.rotation.z = 0.15;
    sentinelHead.add(rightAntenna);

    // Ball Joint
    const ballJointGeo = new THREE.SphereGeometry(0.35, 16, 16);
    const ballJointMat = new THREE.MeshPhysicalMaterial({ color: 0x222222, metalness: 0.9, roughness: 0.15 });
    const ballJoint = new THREE.Mesh(ballJointGeo, ballJointMat);
    ballJoint.position.set(0, -0.3, 0);
    sentinelHead.add(ballJoint);

    // Torso Base
    const torsoGroup = new THREE.Group();
    torsoGroup.scale.set(1.2, 1.2, 1.2);
    scene.add(torsoGroup);

    const shouldersGeo = new THREE.BoxGeometry(3.0, 0.5, 1.3);
    const shouldersMesh = new THREE.Mesh(shouldersGeo, mechanicsMat);
    shouldersMesh.position.set(0, -1.5, -0.2);
    torsoGroup.add(shouldersMesh);

    const chestPlateGeo = new THREE.BoxGeometry(2.0, 0.8, 1.1);
    const chestPlateMesh = new THREE.Mesh(chestPlateGeo, primaryArmorMat);
    chestPlateMesh.position.set(0, -1.2, 0.1);
    torsoGroup.add(chestPlateMesh);

    const leftCollarGeo = new THREE.BoxGeometry(0.9, 0.15, 0.4);
    const leftCollar = new THREE.Mesh(leftCollarGeo, mechanicsMat);
    leftCollar.position.set(-0.7, -0.95, 0.4);
    leftCollar.rotation.z = -0.1;
    torsoGroup.add(leftCollar);

    const rightCollar = leftCollar.clone();
    rightCollar.position.x = 0.7;
    rightCollar.rotation.z = 0.1;
    torsoGroup.add(rightCollar);

    // Central Spine & Pistons
    const spineGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.8, 12);
    const spineMesh = new THREE.Mesh(spineGeo, mechanicsMat);
    spineMesh.position.set(0, -0.75, 0);
    torsoGroup.add(spineMesh);

    const pistonGroup = new THREE.Group();
    pistonGroup.position.set(0, -0.75, 0);
    torsoGroup.add(pistonGroup);

    const pistonRodGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8);
    const pistonBaseGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.45, 8);

    const createPiston = (px: number, pz: number, rotX: number, rotZ: number) => {
      const pCol = new THREE.Group();
      pCol.position.set(px, 0, pz);
      pCol.rotation.x = rotX;
      pCol.rotation.z = rotZ;
      const base = new THREE.Mesh(pistonBaseGeo, mechanicsMat);
      base.position.y = -0.15;
      pCol.add(base);
      const shaft = new THREE.Mesh(pistonRodGeo, mechanicsMat);
      shaft.position.y = 0.15;
      pCol.add(shaft);
      pistonGroup.add(pCol);
    };

    createPiston(-0.35, 0.2, 0.15, 0.18);
    createPiston(0.35, 0.2, 0.15, -0.18);
    createPiston(-0.3, -0.3, -0.15, 0.15);
    createPiston(0.3, -0.3, -0.15, -0.15);

    // DZ PALM Chest Cutout Emblem
    const debossGroup = new THREE.Group();
    debossGroup.position.set(0, -1.2, 0.58);
    torsoGroup.add(debossGroup);

    const glowBackGeo = new THREE.BoxGeometry(0.7, 0.5, 0.05);
    const glowBackMesh = new THREE.Mesh(glowBackGeo, coreMat);
    debossGroup.add(glowBackMesh);

    const borderGeo = new THREE.BoxGeometry(0.76, 0.56, 0.04);
    const borderWireMat = new THREE.MeshBasicMaterial({ color: 0x8c6239, wireframe: true });
    const borderMesh = new THREE.Mesh(borderGeo, borderWireMat);
    borderMesh.position.z = 0.01;
    debossGroup.add(borderMesh);

    const trunkBarGeo = new THREE.BoxGeometry(0.08, 0.42, 0.06);
    const trunkBar = new THREE.Mesh(trunkBarGeo, primaryArmorMat);
    trunkBar.position.z = 0.025;
    debossGroup.add(trunkBar);

    const branchLeftGeo = new THREE.BoxGeometry(0.24, 0.06, 0.06);
    const branchLeft = new THREE.Mesh(branchLeftGeo, primaryArmorMat);
    branchLeft.position.set(-0.16, 0.08, 0.025);
    branchLeft.rotation.z = 0.3;
    debossGroup.add(branchLeft);

    const branchRight = branchLeft.clone();
    branchRight.position.set(0.16, 0.08, 0.025);
    branchRight.rotation.z = -0.3;
    debossGroup.add(branchRight);

    const branchLeft2 = branchLeft.clone();
    branchLeft2.position.set(-0.14, -0.08, 0.025);
    debossGroup.add(branchLeft2);

    const branchRight2 = branchRight.clone();
    branchRight2.position.set(0.14, -0.08, 0.025);
    debossGroup.add(branchRight2);

    // Rotating mecha gear
    const chestCore = new THREE.Group();
    chestCore.position.set(0, -1.2, 0.7);
    torsoGroup.add(chestCore);

    const coreGearGeo = new THREE.RingGeometry(0.48, 0.58, 6);
    const coreGearMat = new THREE.MeshBasicMaterial({ color: 0x8c6239, transparent: true, opacity: 0.4, wireframe: true });
    const coreGearMesh = new THREE.Mesh(coreGearGeo, coreGearMat);
    chestCore.add(coreGearMesh);

    // Hexagonal ring — pedestal below robot
    const hexMat = new THREE.MeshBasicMaterial({ color: 0xffb900, transparent: true, opacity: 0.15, wireframe: true });
    const hexGeo = new THREE.RingGeometry(2.5, 2.55, 6);
    const hexRing = new THREE.Mesh(hexGeo, hexMat);
    hexRing.rotation.x = Math.PI / 2.5;
    hexRing.position.y = -3.5;
    scene.add(hexRing);

    // Inner hex ring for depth
    const hexInnerMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.08, wireframe: true });
    const hexInnerGeo = new THREE.RingGeometry(1.6, 1.64, 6);
    const hexInnerRing = new THREE.Mesh(hexInnerGeo, hexInnerMat);
    hexInnerRing.rotation.x = Math.PI / 2.5;
    hexInnerRing.position.y = -3.5;
    scene.add(hexInnerRing);

    // Visual connector tether — robot base to hex pedestal
    const tetherGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.55, 4);
    const tetherMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.4 });
    const tether = new THREE.Mesh(tetherGeo, tetherMat);
    tether.position.set(0, -3.22, 0);
    scene.add(tether);

    // Side tethers — thinner accent lines
    const sideTetherGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.55, 4);
    const sideTetherMat = new THREE.MeshBasicMaterial({ color: 0xffb900, transparent: true, opacity: 0.2 });
    const leftTether = new THREE.Mesh(sideTetherGeo, sideTetherMat);
    leftTether.position.set(-0.15, -3.22, 0.1);
    scene.add(leftTether);
    const rightTether = new THREE.Mesh(sideTetherGeo, sideTetherMat);
    rightTether.position.set(0.15, -3.22, 0.1);
    scene.add(rightTether);

    (window as any).hexMat = hexMat;

    // Drifting Golden sand
    const pCount = 85;
    const cyanGeo = new THREE.BufferGeometry();
    const cyanPositions = new Float32Array(pCount * 3);
    const cyanVelocities: Array<{ x: number; y: number; jitterSpeed: number; jitterAmp: number }> = [];

    for (let i = 0; i < pCount; i++) {
      cyanPositions[i * 3] = (Math.random() - 0.5) * 6;
      cyanPositions[i * 3 + 1] = (Math.random() - 0.5) * 5;
      cyanPositions[i * 3 + 2] = (Math.random() - 0.5) * 5;
      cyanVelocities.push({
        x: -0.004 - Math.random() * 0.006,
        y: -0.001 - Math.random() * 0.004,
        jitterSpeed: 0.02 + Math.random() * 0.02,
        jitterAmp: 0.002 + Math.random() * 0.003
      });
    }
    cyanGeo.setAttribute('position', new THREE.BufferAttribute(cyanPositions, 3));
    const cyanMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.02, transparent: true, opacity: 0.3 });
    const cyanParticles = new THREE.Points(cyanGeo, cyanMat);
    scene.add(cyanParticles);

    const orangeGeo = new THREE.BufferGeometry();
    const orangePositions = new Float32Array(pCount * 3);
    const orangeVelocities: Array<{ x: number; y: number; jitterSpeed: number; jitterAmp: number }> = [];

    for (let i = 0; i < pCount; i++) {
      orangePositions[i * 3] = (Math.random() - 0.5) * 6;
      orangePositions[i * 3 + 1] = (Math.random() - 0.5) * 5;
      orangePositions[i * 3 + 2] = (Math.random() - 0.5) * 5;
      orangeVelocities.push({
        x: -0.005 - Math.random() * 0.008,
        y: -0.002 - Math.random() * 0.005,
        jitterSpeed: 0.03 + Math.random() * 0.02,
        jitterAmp: 0.003 + Math.random() * 0.004
      });
    }
    orangeGeo.setAttribute('position', new THREE.BufferAttribute(orangePositions, 3));
    const orangeMat = new THREE.PointsMaterial({ color: 0x80f5ff, size: 0.015, transparent: true, opacity: 0.3 });
    const orangeParticles = new THREE.Points(orangeGeo, orangeMat);
    scene.add(orangeParticles);

    cyanGeo.setDrawRange(0, 10);
    orangeGeo.setDrawRange(0, 10);

    (window as any).sentinelParticles = {
      cyan: cyanParticles,
      orange: orangeParticles
    };

    // Holographic periodic interference glitch simulation timer
    let isGlitching = false;
    const glitchInterval = setInterval(() => {
      isGlitching = true;
      setTimeout(() => {
        isGlitching = false;
        primaryArmorMat.wireframe = false;
        mechanicsMat.wireframe = false;
        sentinelHead.scale.set(1.2, 1.2, 1.2);
        sentinelHead.position.set(0, 0, 0);
      }, 120);
    }, 5000);

    // Submit dissolution explosion
    const explosionGeo = new THREE.BufferGeometry();
    const explPositions = new Float32Array(150 * 3);
    const explVelocities: Array<{ x: number; y: number; z: number }> = [];
    for (let i = 0; i < 150; i++) {
      explPositions[i * 3] = 0;
      explPositions[i * 3 + 1] = -1.2;
      explPositions[i * 3 + 2] = 0.5;
      explVelocities.push({
        x: (Math.random() - 0.5) * 0.2,
        y: (Math.random() - 0.5) * 0.2,
        z: (Math.random() - 0.5) * 0.2
      });
    }
    explosionGeo.setAttribute('position', new THREE.BufferAttribute(explPositions, 3));
    const explosionMat = new THREE.PointsMaterial({ color: 0x00f0ff, size: 0.06, transparent: true, opacity: 0 });
    const explosionPoints = new THREE.Points(explosionGeo, explosionMat);
    scene.add(explosionPoints);

    let isExploding = false;
    let explosionProgress = 0;

    let activeRotationSpeed = 0.015;
    let activePulseMultiplier = 1.0;
    let isTyping = false;

    // Tick variables
    let currentRotX = 0;
    let currentRotY = 0;

    const lerp = (start: number, end: number, amt: number) => (1 - amt) * start + amt * end;

    const tick = () => {
      const time = Date.now();
      const contactMouseX = (window as any).contactMouseX || 0;
      const contactMouseY = (window as any).contactMouseY || 0;

      if (mouseSpotlight) {
        mouseSpotlight.position.x = contactMouseX * 6.5;
        mouseSpotlight.position.y = contactMouseY * -6.5;
      }

      const breathingCycle = Math.sin(time * 0.0018) * 0.028;

      if (torsoGroup && !isExploding) {
        torsoGroup.position.y = -1.2 + breathingCycle;
        torsoGroup.scale.set(1.2 + breathingCycle * 0.4, 1.2 + breathingCycle * 0.4, 1.2);
      }

      const heartbeatScale = 1.0 + Math.sin(time * 0.0035) * 0.08 * activePulseMultiplier;

      if (chestCore) {
        chestCore.scale.set(heartbeatScale, heartbeatScale, heartbeatScale);
        chestCore.children[0].rotation.z -= activeRotationSpeed * 1.5;
      }

      if (chestLight) {
        chestLight.intensity = (2.2 + Math.sin(time * 0.0035) * 1.0) * activePulseMultiplier;
      }

      if (sentinelHead && !isExploding) {
        const targetRotY = contactMouseX * 0.9;
        const targetRotX = contactMouseY * 0.6;

        currentRotX = lerp(currentRotX, targetRotX, 0.05);
        currentRotY = lerp(currentRotY, targetRotY, 0.05);

        sentinelHead.rotation.x = currentRotX;
        sentinelHead.rotation.y = currentRotY;
      }

      if (torsoGroup && !isExploding) {
        torsoGroup.rotation.y = lerp(torsoGroup.rotation.y, contactMouseX * 0.12, 0.03);
      }

      if (hexRing) {
        hexRing.rotation.z += activeRotationSpeed * 0.5;
      }

      if (hexInnerRing) {
        hexInnerRing.rotation.z -= activeRotationSpeed * 0.7;
      }

      if (tether) {
        tether.material.opacity = 0.25 + Math.sin(time * 0.003) * 0.15;
      }

      // Swirl particles
      const arrCyan = cyanParticles.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < pCount; i++) {
        arrCyan[i * 3] += cyanVelocities[i].x;
        arrCyan[i * 3 + 1] += cyanVelocities[i].y + Math.sin(time * cyanVelocities[i].jitterSpeed) * cyanVelocities[i].jitterAmp;

        if (arrCyan[i * 3] < -3.5) {
          arrCyan[i * 3] = 3.5;
          arrCyan[i * 3 + 1] = (Math.random() - 0.5) * 5;
        }
        if (arrCyan[i * 3 + 1] < -2.5) arrCyan[i * 3 + 1] = 2.5;
      }
      cyanParticles.geometry.attributes.position.needsUpdate = true;

      const arrOrange = orangeParticles.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < pCount; i++) {
        arrOrange[i * 3] += orangeVelocities[i].x;
        arrOrange[i * 3 + 1] += orangeVelocities[i].y + Math.sin(time * orangeVelocities[i].jitterSpeed) * orangeVelocities[i].jitterAmp;

        if (arrOrange[i * 3] < -3.5) {
          arrOrange[i * 3] = 3.5;
          arrOrange[i * 3 + 1] = (Math.random() - 0.5) * 5;
        }
        if (arrOrange[i * 3 + 1] < -2.5) arrOrange[i * 3 + 1] = 2.5;
      }
      orangeParticles.geometry.attributes.position.needsUpdate = true;

      // Interferences
      if (isGlitching && sentinelHead && !isExploding) {
        sentinelHead.position.x = (Math.random() - 0.5) * 0.09;
        sentinelHead.position.y = (Math.random() - 0.5) * 0.09;
        sentinelHead.scale.set(1.2 + Math.random() * 0.05, 1.2 - Math.random() * 0.05, 1.2);

        if (Math.random() > 0.5) {
          primaryArmorMat.wireframe = true;
          mechanicsMat.wireframe = true;
        } else {
          primaryArmorMat.wireframe = false;
          mechanicsMat.wireframe = false;
        }
      }

      // Explosion
      if (isExploding) {
        explosionProgress += 0.02;
        const positionsArr = explosionPoints.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < 150; i++) {
          positionsArr[i * 3] += explVelocities[i].x;
          positionsArr[i * 3 + 1] += explVelocities[i].y;
          positionsArr[i * 3 + 2] += explVelocities[i].z;
        }
        explosionPoints.geometry.attributes.position.needsUpdate = true;
        explosionMat.opacity = Math.max(0, 1 - explosionProgress);

        if (explosionProgress >= 1) {
          isExploding = false;
          explosionMat.opacity = 0;
        }
      }

      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    };

    tick();

    const handleResize = () => {
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    // Global hook for triggering mecha dissolution on submission
    (window as any).triggerRobotExplosion = () => {
      isExploding = true;
      explosionProgress = 0;
      explosionMat.opacity = 1.0;

      const positionsArr = explosionPoints.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < 150 * 3; i++) {
        positionsArr[i] = 0;
      }
      explosionPoints.geometry.attributes.position.needsUpdate = true;

      gsap.timeline()
        .to(sentinelHead.scale, { x: 1.8, y: 1.8, z: 1.8, duration: 0.15, ease: 'power2.out' })
        .to(sentinelHead.scale, { x: 0, y: 0, z: 0, duration: 0.6, ease: 'power3.inOut' })
        .to(torsoGroup.scale, { x: 0, y: 0, z: 0, duration: 0.6, ease: 'power3.inOut' }, 0);

      gsap.to(hexRing.scale, { x: 0, y: 0, z: 0, duration: 0.5 });
      gsap.to(hexInnerRing.scale, { x: 0, y: 0, z: 0, duration: 0.5 });
      gsap.to(tether.scale, { x: 0, y: 0, z: 0, duration: 0.3 });
      gsap.to(leftTether.scale, { x: 0, y: 0, z: 0, duration: 0.3 });
      gsap.to(rightTether.scale, { x: 0, y: 0, z: 0, duration: 0.3 });
      gsap.to(cyanParticles.scale, { x: 0, y: 0, z: 0, duration: 0.5 });
      gsap.to(orangeParticles.scale, { x: 0, y: 0, z: 0, duration: 0.5 });
    };

    return () => {
      window.removeEventListener('resize', handleResize);
      clearInterval(glitchInterval);
      renderer.dispose();
      (window as any).triggerRobotExplosion = undefined;
      (window as any).sentinelParticles = undefined;
    };
  }, []);

  // Form submit handler with neon signal burst animation
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const form = formRef.current;
    if (!form) return;

    const submitBtn = form.querySelector('.send-btn') as HTMLButtonElement;
    const submitLabel = form.querySelector('.send-label') as HTMLElement;
    if (!submitBtn || !submitLabel) return;

    setSubmitError(null);

    // Collect form data
    const nameInput = form.querySelector('#formName') as HTMLInputElement;
    const emailInput = form.querySelector('#formEmail') as HTMLInputElement;
    const notesInput = form.querySelector('#formMessage') as HTMLTextAreaElement;

    const payload = {
      partner_name: nameInput?.value ?? '',
      email: emailInput?.value ?? '',
      deployment_type: projectType,
      resource_allocation: budget,
      additional_notes: notesInput?.value ?? '',
    };

    // Disable all inputs
    const inputs = form.querySelectorAll('.form-input');
    inputs.forEach((i: any) => (i.disabled = true));
    submitBtn.disabled = true;

    // Show TRANSMITTING... immediately
    gsap.to(submitLabel, { opacity: 0, y: -10, duration: 0.15, onComplete: () => {
      submitLabel.textContent = 'TRANSMITTING...';
      gsap.to(submitLabel, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' });
    }});

    // Fire the network request
    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error || 'SUBMISSION_FAILED');
        return data;
      })
      .then(() => {
        // Success — play the burst → explosion → success panel animation
        const submitRect = submitBtn.getBoundingClientRect();
        const canvasContainer = containerRef.current;
        if (!canvasContainer) return;
        const canvasRect = canvasContainer.getBoundingClientRect();

        const burstLine = document.createElement('div');
        burstLine.className = 'signal-burst-line';
        document.body.appendChild(burstLine);

        gsap.set(burstLine, {
          left: submitRect.left + submitRect.width / 2,
          top: submitRect.top + submitRect.height / 2,
          width: 0,
          opacity: 1
        });

        const burstTl = gsap.timeline();
        burstTl
          .to(burstLine, {
            left: canvasRect.left + canvasRect.width / 2,
            top: canvasRect.top + canvasRect.height / 2,
            width: 250,
            opacity: 1,
            duration: 0.45,
            ease: 'power2.in'
          })
          .to(burstLine, {
            width: 0,
            opacity: 0,
            duration: 0.2,
            onComplete: () => {
              burstLine.remove();
              if ((window as any).triggerRobotExplosion) {
                (window as any).triggerRobotExplosion();
              }
            }
          })
          .to(form, { filter: 'blur(15px)', opacity: 0, duration: 0.6, ease: 'power2.inOut' })
          .call(() => {
            form.style.display = 'none';
            if (successPanelRef.current) {
              successPanelRef.current.style.display = 'flex';
              gsap.fromTo(successPanelRef.current,
                { filter: 'blur(15px)', opacity: 0, y: 30 },
                { filter: 'blur(0px)', opacity: 1, y: 0, duration: 1.0, ease: 'power3.out' }
              );
            }
          });
      })
      .catch((err) => {
        console.error('[contact] Submission failed:', err);
        // Re-enable the form
        inputs.forEach((i: any) => (i.disabled = false));
        submitBtn.disabled = false;
        submitLabel.textContent = 'EXECUTE_DEPLOYMENT';
        gsap.set(submitLabel, { opacity: 1, y: 0 });
        setSubmitError('> ERROR: SUBMISSION_FAILED — TRY AGAIN');
      });
  };

  // Focus gestures
  const handleInputFocus = () => {
    const eyeMat = (window as any).sentinelEyeMat;
    if (eyeMat) {
      gsap.to(eyeMat.color, { r: 0.0, g: 0.94, b: 1.0, duration: 0.2 });
      gsap.to(eyeMat, { emissiveIntensity: 6.5, duration: 0.25 });
    }
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!e.target.value.trim()) {
      e.target.closest('.form-group')?.classList.remove('focused');
    }
    const eyeMat = (window as any).sentinelEyeMat;
    if (eyeMat) {
      gsap.to(eyeMat.color, { r: 0.0, g: 0.94, b: 1.0, duration: 0.35 });
      gsap.to(eyeMat, { emissiveIntensity: 3.5, duration: 0.35 });
    }
  };

  // Prefill pending estimation if any
  useEffect(() => {
    const pendingEstimate = sessionStorage.getItem('pending_estimate');
    if (pendingEstimate) {
      const msgField = document.getElementById('formMessage') as HTMLTextAreaElement;
      if (msgField) {
        msgField.value = pendingEstimate;
        msgField.closest('.form-group')?.classList.add('focused');
        sessionStorage.removeItem('pending_estimate');
        setTimeout(calculateFormSync, 100);
      }
    }
  }, []);

  return (
    <section className="site-footer snap-item" id="contact" data-bg-color="#0a1410">
      <div className="contact-grain"></div>

      <div className="contact-container">
        <div className="contact-grid">
          {/* Left Panel: form */}
          <div className="contact-left-panel">
            <h2 className="connection-headline" aria-label="SYSTEM_INITIATE">
              <span className="headline-line">SYSTEM_</span>
              <span className="headline-line text-outline">INITIATE</span>
            </h2>

            {/* Success panel */}
            <div ref={successPanelRef} className="transmission-success" id="transmissionSuccess" style={{ display: 'none' }}>
              <h3 className="success-title">TRANSMISSION_<br />SUCCESSFUL</h3>
              <p className="success-meta">DATA_STREAM: SECURE // CONNECTIVITY: ONLINE</p>
              <div className="success-graphic" aria-hidden="true">
                <div className="pulse-ring"></div>
                <div className="pulse-ring-slow"></div>
                <div className="success-indicator-dot"></div>
              </div>
            </div>

            {/* Connection Form */}
            <form ref={formRef} className="connection-form" id="connectionForm" autoComplete="off" onSubmit={handleFormSubmit}>
              <div className="sync-meter-hud" aria-hidden="true">
                <div className="sync-meter-track">
                  <div ref={syncMeterFillRef} className="sync-meter-fill" id="syncMeterFill"></div>
                </div>
                <div ref={syncMeterReadoutRef} className="sync-meter-readout" id="syncMeterReadout">SYNC: 00%</div>
              </div>

              <div className="form-group">
                <div className="form-label-row">
                  <label htmlFor="formName" className="form-label">PARTNER_ID:</label>
                  <span className="sync-status">SYNCING</span>
                </div>
                <input
                  type="text"
                  id="formName"
                  name="name"
                  className="form-input"
                  placeholder="[ ENTER YOUR NAME ]"
                  required
                  onFocus={handleInputFocus}
                  onInput={calculateFormSync}
                  onBlur={handleInputBlur}
                />
                <div className="form-underline"></div>
              </div>

              <div className="form-group">
                <div className="form-label-row">
                  <label htmlFor="formEmail" className="form-label">COMMS_PROTOCOL:</label>
                  <span className="sync-status">SYNCING</span>
                </div>
                <input
                  type="email"
                  id="formEmail"
                  name="email"
                  className="form-input"
                  placeholder="[ ENTER EMAIL ADDRESS ]"
                  required
                  onFocus={handleInputFocus}
                  onInput={calculateFormSync}
                  onBlur={handleInputBlur}
                />
                <div className="form-underline"></div>
              </div>

              {/* PROJECT TYPE CHIPS */}
              <div className="form-group">
                <div className="form-label-row">
                  <label className="form-label">DEPLOYMENT_TYPE:</label>
                  <span className="sync-status">SYNCING</span>
                </div>
                <input type="hidden" id="formProjectType" name="project_type" value={projectType} required />
                <div className="tech-chip-group" data-target="formProjectType">
                  {['E-COMMERCE', 'WEB_APP', 'CREATIVE_PORTFOLIO', 'SAAS_PLATFORM'].map((val) => (
                    <button
                      key={val}
                      type="button"
                      className={`tech-chip ${projectType === val ? 'active' : ''}`}
                      onClick={() => setProjectType(val)}
                    >
                      [ {val} ]
                    </button>
                  ))}
                </div>
              </div>

              {/* RESOURCE CHIPS */}
              <div className="form-group">
                <div className="form-label-row">
                  <label className="form-label">RESOURCE_ALLOCATION:</label>
                  <span className="sync-status">SYNCING</span>
                </div>
                <input type="hidden" id="formBudget" name="budget" value={budget} required />
                <div className="tech-chip-group" data-target="formBudget">
                  {['< $1,000', '$1,000 - $5,000', '$5,000+'].map((val) => (
                    <button
                      key={val}
                      type="button"
                      className={`tech-chip ${budget === val ? 'active' : ''}`}
                      onClick={() => setBudget(val)}
                    >
                      [ {val} ]
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <div className="form-label-row">
                  <label htmlFor="formMessage" className="form-label">ADDITIONAL_METADATA:</label>
                  <span className="sync-status">SYNCING</span>
                </div>
                <textarea
                  id="formMessage"
                  name="message"
                  className="form-input text-area"
                  placeholder="[ ENTER OBSERVATIONS ]"
                  required
                  onFocus={handleInputFocus}
                  onInput={calculateFormSync}
                  onBlur={handleInputBlur}
                ></textarea>
                <div className="form-underline"></div>
              </div>

              <div className="btn-wrap">
                <button type="submit" className="send-btn magnetic-item" aria-label="Execute System Deployment" {...magnetic}>
                  <span className="send-fill"></span>
                  <span className="send-label">EXECUTE_DEPLOYMENT</span>
                  <span className="send-arrow">↗</span>
                </button>
              </div>

              {submitError && (
                <div className="form-error-msg">{submitError}</div>
              )}
            </form>
          </div>

          {/* Right Panel: sentinel viewport */}
          <div className="contact-right-panel">
            <div className="sentinel-viewport-wrapper">
              <div className="corner-bracket corner-bracket--tl" aria-hidden="true"></div>
              <div className="corner-bracket corner-bracket--tr" aria-hidden="true"></div>
              <div className="corner-bracket corner-bracket--bl" aria-hidden="true"></div>
              <div className="corner-bracket corner-bracket--br" aria-hidden="true"></div>

              <div className="sentinel-watermark-text" aria-hidden="true">TRANSMITTING_TO_FUTURE</div>

              <div ref={containerRef} className="robot-canvas-container" id="contactRobotCanvas"></div>

              <div className="sentinel-hud-header">
                <span className="hud-protocol">// PROTOCOL: OASIS_SENTINEL_V2</span>
                <span className="hud-status">
                  <span className="pulsating-green-dot"></span>
                  <span className="status-text">SYSTEM_ONLINE</span>
                </span>
              </div>

              <div className="sentinel-hud-footer">
                <div ref={robotHudReadoutRef} className="robot-hud-readout" id="robotHudReadout">// CORE_RESPONSE: STABLE</div>

                <div className="connection-side-hud">
                  <a href="https://instagram.com/dz.palm" target="_blank" rel="noopener noreferrer" className="social-tag social-tag--primary magnetic-item" {...magnetic}>[ IG: @DZ.PALM ]</a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer Bar */}
        <footer className="footer-bottom-bar">
          <span className="copyright">/* © 2026 DZ PALM — ALGERIAN ROOTS // GLOBAL VISION */</span>
          <span className="code-symbol tech-element" style={{ fontSize: '10px', opacity: 0.3 }}>
            // SYSTEM_BOOT: OK // PROD_NODE_99
          </span>
        </footer>
      </div>
    </section>
  );
}
