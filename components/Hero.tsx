'use client';

import { useEffect, useRef, useCallback } from 'react';
import { gsap } from 'gsap';
import { TextScramble } from '@/lib/textScramble';
import { useMagneticButton } from '@/lib/useMagneticButton';

interface HeroProps {
  preloaderOpen: boolean;
  onClientPortalClick: () => void;
}

function getIsMobile() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(max-width: 768px)').matches;
}

function getPrefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function Hero({ preloaderOpen, onClientPortalClick }: HeroProps) {
  const palmTextRef = useRef<HTMLSpanElement>(null);
  const titleDzRef = useRef<HTMLSpanElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const magnetic = useMagneticButton();

  // ──────────────────────────────────────────────
  // 1. Desktop: existing animations (unchanged)
  // 2. Mobile: touch parallax on palm image + idle sway
  // ──────────────────────────────────────────────
  useEffect(() => {
    const isMobile = getIsMobile();
    const reducedMotion = getPrefersReducedMotion();

    // 1. Slow ambient breathing — scale 1.0 → 1.03 → 1.0, 10s loop
    if (palmTextRef.current) {
      gsap.to(palmTextRef.current, {
        scale: 1.03,
        duration: 10,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        transformOrigin: 'center bottom'
      });
    }

    // 2. Ultra-Smooth Fluid SVG Ripple
    const palmTurbulence = document.getElementById('palmRippleTurbulence');
    const palmDisplace = document.getElementById('palmRippleMap');

    if (palmTurbulence && palmDisplace) {
      gsap.to(palmTurbulence, {
        attr: { baseFrequency: '0.008 0.008' },
        duration: 25,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true
      });

      gsap.to(palmDisplace, {
        attr: { scale: 15 },
        duration: 20,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: 2
      });
    }

    // 3. Desktop hover: outline → solid white fill (unchanged)
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const palmEl = palmTextRef.current;
    if (palmEl && !isTouch) {
      const clamp2px = 3;
      let fillProgress = { p: 0 };
      let fillTween: gsap.core.Tween | null = null;

      const onEnter = () => {
        if (fillTween) fillTween.kill();
        fillTween = gsap.to(fillProgress, {
          p: 1,
          duration: 0.6,
          ease: 'power4.out',
          onUpdate() {
            if (palmEl) {
              palmEl.style.color = `rgba(255,255,255,${fillProgress.p})`;
              palmEl.style.webkitTextStroke = `${Math.max(0, clamp2px * (1 - fillProgress.p))}px white`;
            }
          }
        });
      };

      const onLeave = () => {
        if (fillTween) fillTween.kill();
        fillTween = gsap.to(fillProgress, {
          p: 0,
          duration: 0.6,
          ease: 'power4.out',
          onUpdate() {
            if (palmEl) {
              palmEl.style.color = `rgba(255,255,255,${fillProgress.p})`;
              palmEl.style.webkitTextStroke = `${Math.max(0, clamp2px * (1 - fillProgress.p))}px white`;
            }
          }
        });
      };

      palmEl.addEventListener('mouseenter', onEnter);
      palmEl.addEventListener('mouseleave', onLeave);

      return () => {
        palmEl.removeEventListener('mouseenter', onEnter);
        palmEl.removeEventListener('mouseleave', onLeave);
      };
    }

    // ──────────────────────────────────────────────
    // 4. MOBILE ONLY: Palm tree touch parallax + idle sway
    // ──────────────────────────────────────────────
    if (isMobile && !reducedMotion) {
      const palmImg = document.getElementById('palmImg');
      const heroEl = heroRef.current;
      if (!palmImg || !heroEl) return;

      let touching = false;
      let currentX = 0;
      let currentY = 0;
      let currentRot = 0;
      let idleTween: gsap.core.Tween | null = null;

      // Idle sway: gentle breeze when not touching
      const startIdle = () => {
        if (touching) return;
        idleTween = gsap.to(palmImg, {
          x: '+=6',
          rotation: 0.8,
          duration: 3.5,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          overwrite: false
        });
      };

      const stopIdle = () => {
        if (idleTween) {
          idleTween.kill();
          idleTween = null;
        }
      };

      const onTouchStart = (e: TouchEvent) => {
        touching = true;
        stopIdle();
      };

      const onTouchMove = (e: TouchEvent) => {
        if (!touching) return;
        const touch = e.touches[0];
        const rect = heroEl.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const normX = (touch.clientX - centerX) / (rect.width / 2);
        const normY = (touch.clientY - centerY) / (rect.height / 2);

        const targetX = gsap.utils.clamp(-18, 18, normX * 18);
        const targetY = gsap.utils.clamp(-12, 12, normY * 12);
        const targetRot = gsap.utils.clamp(-3, 3, normX * 3);

        currentX += (targetX - currentX) * 0.12;
        currentY += (targetY - currentY) * 0.12;
        currentRot += (targetRot - currentRot) * 0.12;

        gsap.set(palmImg, { x: currentX, y: currentY, rotation: currentRot });
      };

      const onTouchEnd = () => {
        touching = false;
        // Spring back to center
        gsap.to(palmImg, {
          x: 0,
          y: 0,
          rotation: 0,
          duration: 1.2,
          ease: 'elastic.out(1, 0.4)',
          onComplete: () => {
            currentX = 0;
            currentY = 0;
            currentRot = 0;
            startIdle();
          }
        });
      };

      heroEl.addEventListener('touchstart', onTouchStart, { passive: true });
      heroEl.addEventListener('touchmove', onTouchMove, { passive: true });
      heroEl.addEventListener('touchend', onTouchEnd, { passive: true });

      // Start idle sway after a short delay (only if still untouched)
      let cancelled = false;
      const idleDelay = setTimeout(() => {
        if (!cancelled && !touching) startIdle();
      }, 1500);

      return () => {
        cancelled = true;
        heroEl.removeEventListener('touchstart', onTouchStart);
        heroEl.removeEventListener('touchmove', onTouchMove);
        heroEl.removeEventListener('touchend', onTouchEnd);
        clearTimeout(idleDelay);
        stopIdle();
        if (palmImg) gsap.set(palmImg, { x: 0, y: 0, rotation: 0 });
      };
    }
  }, []);

  // ──────────────────────────────────────────────
  // 5. MOBILE ONLY: Headline entrance animation
  //    (polish layer on top of preloader's .gs-reveal)
  // ──────────────────────────────────────────────
  useEffect(() => {
    if (!preloaderOpen) {
      const isMobile = getIsMobile();
      const reducedMotion = getPrefersReducedMotion();

      // Desktop: TextScramble reveal (unchanged)
      if (!isMobile) {
        if (titleDzRef.current) {
          const scram = new TextScramble(titleDzRef.current);
          scram.setText('DZ');
        }
        if (palmTextRef.current) {
          const scram = new TextScramble(palmTextRef.current);
          scram.setText('PALM');
        }
        return;
      }

      // Mobile: skip TextScramble, use GSAP staggered entrance instead
      if (reducedMotion) {
        // Just show everything immediately
        gsap.set([titleDzRef.current, palmTextRef.current], { opacity: 1, y: 0, filter: 'blur(0px)' });
        return;
      }

      // Hide headline initially (override preloader's .gs-reveal)
      const tl = gsap.timeline({ delay: 0.1 });
      tl.set(titleDzRef.current, { opacity: 0, y: 30, filter: 'blur(6px)' });
      tl.set(palmTextRef.current, { opacity: 0, y: 40, filter: 'blur(8px)' });

      // DZ enters first
      tl.to(titleDzRef.current, {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: 0.55,
        ease: 'power3.out'
      });

      // PALM enters 150ms later
      tl.to(palmTextRef.current, {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: 0.65,
        ease: 'power3.out'
      }, '-=0.35');

      // 6. Glitch flicker on PALM — fires every 6-8 seconds
      let glitchTimer: ReturnType<typeof setInterval> | null = null;
      const flickerEl = palmTextRef.current;

      const runGlitch = () => {
        if (!flickerEl) return;
        const flickerTl = gsap.timeline();
        flickerTl
          .to(flickerEl, { textShadow: '2px 0 #ff0040, -2px 0 #00f0ff', duration: 0.05 })
          .to(flickerEl, { textShadow: '-1px 0 #ff0040, 1px 0 #00f0ff', duration: 0.05 })
          .to(flickerEl, { textShadow: '1px 1px #ff0040, -1px -1px #00f0ff', duration: 0.04 })
          .to(flickerEl, { textShadow: 'none', duration: 0.06 });
      };

      // Start glitch flicker after entrance animation completes
      const startGlitch = setTimeout(() => {
        runGlitch();
        glitchTimer = setInterval(runGlitch, 6000 + Math.random() * 2000);
      }, 1400);

      return () => {
        clearTimeout(startGlitch);
        if (glitchTimer) clearInterval(glitchTimer);
        if (flickerEl) gsap.set(flickerEl, { textShadow: 'none' });
      };
    }
  }, [preloaderOpen]);

  return (
    <section className="hero section-padding" id="hero" ref={heroRef}>
      <div className="bg-code-layer code-font tech-element" aria-hidden="true" style={{ top: '25%', left: '5%' }}>
        const DZ_PALM =
        {'{'}<br />&nbsp;&nbsp;type: &apos;Culture&apos;,<br />&nbsp;&nbsp;vision: &apos;Global&apos;,<br />&nbsp;&nbsp;env:
        &apos;Production&apos;<br />{'}'};<br />initSystem(DZ_PALM);
      </div>
      <div className="sys-log top-right tech-element">BUILD_VERSION: 1.0.24</div>
      
      {/* 3D Image Parallax */}
      <div className="palm-stage" id="palmStage" aria-hidden="true">
        <img src="/palm-3d.png" id="palmImg" alt="DZ Palm 3D Graphic" className="floating-palm" />
      </div>

      {/* Hero Typography */}
      <div className="hero-content">
        <div className="hero-top-text gs-reveal">ALGERIAN ROOTS / GLOBAL VISION</div>

        <h1 className="hero-title">
          <span ref={titleDzRef} className="title-word-dz gs-reveal scramble-text">DZ</span>
          <span ref={palmTextRef} className="title-word-palm gs-reveal scramble-text palm-ripple" id="palmText">
            PALM
          </span>
        </h1>

        <div className="hero-footer-row gs-reveal">
          <div className="hero-brutalist-badge">
            2026<br />EDITION
          </div>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <a href="#work" className="cta-brutalist magnetic-item haptic-btn" {...magnetic}>
              <span className="code-symbol">{'{'}</span> ENTER GALLERY ↘ <span className="code-symbol">{'}'}</span>
            </a>
            <a
              href="#"
              id="clientPortalBtn"
              className="cta-brutalist magnetic-item haptic-btn"
              {...magnetic}
              onClick={(e) => {
                e.preventDefault();
                onClientPortalClick();
              }}
            >
              <span className="code-symbol">[</span> CLIENT_LOGIN <span className="code-symbol">]</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
