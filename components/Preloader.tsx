'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { TextScramble } from '@/lib/textScramble';

interface PreloaderProps {
  onComplete: () => void;
}

export default function Preloader({ onComplete }: PreloaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressTextRef = useRef<HTMLDivElement>(null);
  const reactorProgressRef = useRef<SVGCircleElement>(null);
  const subtextRef = useRef<HTMLDivElement>(null);
  const bottomLeftRef = useRef<HTMLDivElement>(null);
  const liquidCharsRef = useRef<HTMLSpanElement[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;

    // Set initial opacity to reveal elements once loaded
    gsap.set('.gs-reveal', { opacity: 0 });

    const subtextEl = subtextRef.current;
    let subtextScramble: TextScramble | null = null;
    if (subtextEl) {
      subtextScramble = new TextScramble(subtextEl);
    }

    const milestones = [
      { threshold: 0, text: 'SYSTEM_BOOT_SEQUENCE...' },
      { threshold: 20, text: 'ESTABLISHING_NEURAL_LINK...' },
      { threshold: 45, text: 'SYNCING_OASIS_SENTINEL_V2...' },
      { threshold: 70, text: 'CALIBRATING_HYDRAULIC_SPINE...' },
      { threshold: 90, text: 'CORE_ORGANISM_ONLINE.' }
    ];

    const systemLogs = [
      "[LOADING_CORE_SHADERS...]",
      "[COMPILING_WEBGL_PIPELINES...]",
      "[ESTABLISHING_NEURAL_LINK...]",
      "[SYNCING_OASIS_SENTINEL_V2...]",
      "[CALIBRATING_KINETICS...]",
      "[ENGAGING_BRONZE_SPINE...]",
      "[HEARTBEAT_ACTIVE_ORANGE...]",
      "[CALIBRATING_HYDRAULICS...]",
      "[MEM_CHECK: 0x7FFA21B // OK]",
      "[SYSTEM_LAUNCH_INITIATED]"
    ];

    let currentLogIdx = 0;
    const printedLogs: string[] = [];
    let lastMilestone = '';

    const updatePreloaderSubtext = (p: number) => {
      if (!subtextScramble) return;
      let targetMsg = '';
      for (let i = milestones.length - 1; i >= 0; i--) {
        if (p >= milestones[i].threshold) {
          targetMsg = milestones[i].text;
          break;
        }
      }
      if (targetMsg && lastMilestone !== targetMsg) {
        lastMilestone = targetMsg;
        subtextScramble.setText(targetMsg);
      }
    };

    const loadObj = { progress: 0 };
    const tl = gsap.to(loadObj, {
      progress: 100,
      duration: 3.0, // Speedometer roll
      ease: 'power2.out',
      onUpdate: () => {
        const p = Math.round(loadObj.progress);

        if (progressTextRef.current) {
          progressTextRef.current.textContent = `${String(p).padStart(2, '0')}%`;
        }

        if (reactorProgressRef.current) {
          const circumference = 471.2;
          const offset = circumference - (p / 100) * circumference;
          reactorProgressRef.current.style.strokeDashoffset = String(offset);
        }

        liquidCharsRef.current.forEach((char) => {
          if (char) {
            char.style.setProperty('--clip-y', `${100 - p}%`);
          }
        });

        const targetLogIdx = Math.min(Math.floor(p / 10), systemLogs.length - 1);
        if (targetLogIdx >= currentLogIdx) {
          for (let idx = currentLogIdx; idx <= targetLogIdx; idx++) {
            printedLogs.push(systemLogs[idx]);
          }
          currentLogIdx = targetLogIdx + 1;
          if (bottomLeftRef.current) {
            bottomLeftRef.current.innerHTML = printedLogs.slice(-4).join("<br>");
          }
        }

        updatePreloaderSubtext(p);
      },
      onComplete: () => {
        // High-Speed split panels exit
        const exitTl = gsap.timeline({
          onComplete: () => {
            onComplete();
          }
        });

        exitTl
          .to('.preloader-center', {
            scale: 0.8,
            opacity: 0,
            filter: 'blur(15px)',
            duration: 0.6,
            ease: 'power3.in'
          })
          .to('.preloader-cell', {
            opacity: 0,
            duration: 0.4,
            ease: 'power2.in'
          }, '-=0.4')
          .to('#preloaderSplitLeft', {
            xPercent: -100,
            duration: 0.9,
            ease: 'power4.inOut'
          }, '-=0.2')
          .to('#preloaderSplitRight', {
            xPercent: 100,
            duration: 0.9,
            ease: 'power4.inOut'
          }, '-=0.9')
          .to(containerRef.current, {
            opacity: 0,
            duration: 0.9,
            ease: 'power2.inOut'
          }, '-=0.9')
          .fromTo('.gs-reveal',
            { y: 60, opacity: 0, filter: 'blur(10px)' },
            { y: 0, opacity: 1, filter: 'blur(0px)', duration: 1.1, stagger: 0.1, ease: 'power3.out' },
            '-=0.6'
          );
      }
    });

    return () => {
      tl.kill();
    };
  }, [onComplete]);

  return (
    <div id="preloader" ref={containerRef} className="preloader">
      <div className="preloader-grain"></div>
      <div className="preloader-tech-grid" id="preloaderTechGrid"></div>
      <div className="preloader-split-left" id="preloaderSplitLeft"></div>
      <div className="preloader-split-right" id="preloaderSplitRight"></div>

      <div className="preloader-grid">
        <div className="preloader-cell pt-top-left" id="preloaderTopLeft">// SYSTEM_BOOT: INIT_SEQUENCE</div>
        <div className="preloader-cell pt-top-right" id="preloaderTopRight">NODE_ID: ALGIERS_GLOBAL</div>

        <div className="preloader-center">
          <div className="reactor-container">
            <svg className="reactor-gauge" viewBox="0 0 200 200">
              <circle className="reactor-ring-outer" cx="100" cy="100" r="85" fill="none" stroke="rgba(255, 69, 0, 0.15)"
                strokeWidth="2" strokeDasharray="6,4"></circle>
              <circle ref={reactorProgressRef} className="reactor-ring-inner" id="reactorProgress" cx="100" cy="100" r="75" fill="none"
                stroke="#FF4500" strokeWidth="4" strokeDasharray="471.2" strokeDashoffset="471.2"
                strokeLinecap="round" transform="rotate(-90 100 100)"></circle>
            </svg>
            <div className="reactor-center-content">
              <div className="reactor-monogram">DZ</div>
            </div>
          </div>

          <div className="liquid-typography" id="liquidPalm">
            {['P', 'A', 'L', 'M'].map((char, index) => (
              <span
                key={index}
                ref={(el) => {
                  if (el) liquidCharsRef.current[index] = el;
                }}
                className="liquid-char"
                data-char={char}
              >
                {char}
              </span>
            ))}
          </div>

          <div className="preloader-meta-row">
            <div ref={progressTextRef} className="preloader-percentage-num" id="progressPercentage">00%</div>
          </div>
          <div ref={subtextRef} className="preloader-subtext" id="preloaderSubtext">INITIALIZING_CORE_SERVICES...</div>
        </div>

        <div ref={bottomLeftRef} className="preloader-cell pt-bottom-left" id="preloaderBottomLeft">
          /* INITIALIZING DIGITAL ORGANISM */
        </div>
        <div className="preloader-cell pt-bottom-right" id="preloaderBottomRight">PROD_NODE_99 // [OK]</div>
      </div>
    </div>
  );
}
