'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

export default function CustomCursor() {
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const cursorGlowRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    // Check if touch device
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch) return;

    const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const cursorOuter = { x: mouse.x, y: mouse.y };
    const cursorInner = { x: mouse.x, y: mouse.y };
    const trailPos = [
      { x: mouse.x, y: mouse.y },
      { x: mouse.x, y: mouse.y },
      { x: mouse.x, y: mouse.y }
    ];
    let globalParallaxX = 0;
    let globalParallaxY = 0;
    let currentPalmX = 0;
    let currentPalmY = 0;
    let time = 0;
    let animId = 0;

    const lerp = (start: number, end: number, amt: number) => (1 - amt) * start + amt * end;

    const onMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;

      // Update HUD coordinates if present
      const hudX = document.getElementById('hud-x');
      const hudY = document.getElementById('hud-y');
      if (hudX && hudY) {
        hudX.innerText = (e.clientX / window.innerWidth * 100).toFixed(2);
        hudY.innerText = (e.clientY / window.innerHeight * 100).toFixed(2);
      }
    };

    const onMouseDown = () => {
      if (cursorDotRef.current) {
        cursorDotRef.current.classList.add('click-pulse');
        setTimeout(() => cursorDotRef.current?.classList.remove('click-pulse'), 200);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);

    // Global delegation for hover states
    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const interactive = target.closest('a, button, .proj-card, .magnetic-item, [role="button"]');
      const editorial = target.closest('.editorial-card, .viewfinder');

      if (interactive) {
        if (cursorDotRef.current && !interactive.classList.contains('editorial-card')) {
          cursorDotRef.current.classList.add('hover-active');
        }
        if (cursorGlowRef.current) {
          cursorGlowRef.current.classList.add('hover-active');
        }
      }

      if (editorial) {
        if (cursorDotRef.current) {
          cursorDotRef.current.classList.remove('hover-active');
          cursorDotRef.current.classList.add('view-project-mode');
          if (!cursorDotRef.current.querySelector('svg')) {
            cursorDotRef.current.innerHTML = `
              <svg viewBox="0 0 100 100">
                <path id="circlePath" d="M 50, 50 m -35, 0 a 35,35 0 1,1 70,0 a 35,35 0 1,1 -70,0" fill="none" />
                <text>
                  <textPath href="#circlePath" startOffset="0%">VIEW_PROJECT - VIEW_PROJECT - </textPath>
                </text>
              </svg>
            `;
          }
        }
        if (cursorGlowRef.current) {
          cursorGlowRef.current.classList.add('hover-active');
        }
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const interactive = target.closest('a, button, .proj-card, .magnetic-item, [role="button"]');
      const editorial = target.closest('.editorial-card, .viewfinder');

      if (interactive) {
        if (cursorDotRef.current) {
          cursorDotRef.current.classList.remove('hover-active');
        }
        if (cursorGlowRef.current) {
          cursorGlowRef.current.classList.remove('hover-active');
        }
      }

      if (editorial) {
        if (cursorDotRef.current) {
          cursorDotRef.current.classList.remove('view-project-mode');
          cursorDotRef.current.innerHTML = '';
        }
        if (cursorGlowRef.current) {
          cursorGlowRef.current.classList.remove('hover-active');
        }
      }
    };

    document.addEventListener('mouseover', onMouseOver);
    document.addEventListener('mouseout', onMouseOut);

    // Magnetic hover effect is now handled per-element via useMagneticButton hook.
    // No global DOM-touching magnetic listeners here.

    // FPS calculations
    const fpsCounterEl = document.getElementById('fpsCounter');
    let frames = 0;
    let lastFpsTime = performance.now();
    let currentFps = 60;

    const centralRenderLoop = () => {
      time += 0.05;
      frames++;

      const now = performance.now();
      if (now - lastFpsTime >= 500) {
        currentFps = Math.round((frames * 1000) / (now - lastFpsTime));
        const jitter = Math.floor(Math.random() * 3) - 1;
        let displayFps = currentFps > 60 ? 60 : currentFps;
        if (displayFps >= 58) displayFps += jitter;
        if (displayFps > 60) displayFps = 60;

        if (fpsCounterEl) fpsCounterEl.innerText = `FPS: ${displayFps}`;

        frames = 0;
        lastFpsTime = now;
      }

      // 1. Lerp Cursor & Trails
      const isViewingProject = cursorDotRef.current?.classList.contains('view-project-mode');
      const innerLerp = isViewingProject ? 0.05 : 0.15;
      cursorOuter.x = lerp(cursorOuter.x, mouse.x, 0.1);
      cursorOuter.y = lerp(cursorOuter.y, mouse.y, 0.1);
      cursorInner.x = lerp(cursorInner.x, mouse.x, innerLerp);
      cursorInner.y = lerp(cursorInner.y, mouse.y, innerLerp);

      if (cursorGlowRef.current) {
        cursorGlowRef.current.style.transform = `translate3d(calc(${cursorOuter.x}px - 50%), calc(${cursorOuter.y}px - 50%), 0)`;
      }
      if (cursorDotRef.current) {
        cursorDotRef.current.style.transform = `translate3d(calc(${cursorInner.x}px - 50%), calc(${cursorInner.y}px - 50%), 0)`;
      }

      // Cursor Trails
      trailPos.forEach((pos, idx) => {
        const prev = idx === 0 ? cursorInner : trailPos[idx - 1];
        pos.x = lerp(pos.x, prev.x, 0.35);
        pos.y = lerp(pos.y, prev.y, 0.35);

        const trailEl = trailRefs.current[idx];
        if (trailEl) {
          trailEl.style.transform = `translate3d(calc(${pos.x}px - 50%), calc(${pos.y}px - 50%), 0)`;
        }
      });

      // 2. Velocity Marquee Skew & Speed
      const lenis = (window as any).lenis;
      if (lenis) {
        const velocity = lenis.velocity || 0;
        const mappedVelocity = Math.abs(velocity) / 50;
        const targetTimeScale = 1 + mappedVelocity;

        const marquees = document.querySelectorAll('.marquee-item');
        marquees.forEach((m: any) => {
          if (m._marqueeTween) {
            const currentTS = m._marqueeTween.timeScale();
            m._marqueeTween.timeScale(currentTS + (targetTimeScale - currentTS) * 0.1);
          }
        });
        const heroMarquees = document.querySelectorAll('.hero-marquee-item');
        heroMarquees.forEach((m: any) => {
          if (m._marqueeTween) {
            const currentTS = m._marqueeTween.timeScale();
            m._marqueeTween.timeScale(currentTS + (targetTimeScale - currentTS) * 0.1);
          }
        });

        const skewAmount = velocity * -0.05;
        const currentSkew = gsap.getProperty('.marquee-wrapper', 'skewX') as number || 0;
        gsap.set('.marquee-wrapper', { skewX: lerp(currentSkew, skewAmount, 0.1) });

        const heroSkewAmount = velocity * -0.02;
        const currentHeroSkew = gsap.getProperty('.hero-marquee-wrapper', 'skewX') as number || 0;
        gsap.set('.hero-marquee-wrapper', { skewX: lerp(currentHeroSkew, heroSkewAmount, 0.1) });
      }

      // 3. 2D Image Parallax (floating palm image in Hero)
      const palmImg = document.getElementById('palmImg');
      if (palmImg) {
        const floatY = Math.sin(time * 0.5) * 15;
        const targetX = ((mouse.x - window.innerWidth / 2) / window.innerWidth) * 40;
        const targetY = ((mouse.y - window.innerHeight / 2) / window.innerHeight) * 40;

        currentPalmX = lerp(currentPalmX, targetX, 0.05);
        currentPalmY = lerp(currentPalmY, targetY + floatY, 0.05);

        gsap.set(palmImg, { x: currentPalmX, y: currentPalmY });
      }

      // 4. Depth Parallax on .parallax-layer elements
      const px = ((mouse.x - window.innerWidth / 2) / window.innerWidth) * 100;
      const py = ((mouse.y - window.innerHeight / 2) / window.innerHeight) * 100;
      globalParallaxX = lerp(globalParallaxX, px, 0.05);
      globalParallaxY = lerp(globalParallaxY, py, 0.05);

      document.querySelectorAll('.parallax-layer').forEach((layer) => {
        const speed = parseFloat(layer.getAttribute('data-parallax') || '0.05');
        gsap.set(layer, { x: globalParallaxX * speed * 10, y: globalParallaxY * speed * 10 });
      });

      // 5. Contact Section Mouse Tilting
      const leftPanel = document.querySelector('.contact-left-panel') as HTMLElement;
      const isTouch = window.matchMedia('(pointer: coarse)').matches;
      if (leftPanel && !isTouch) {
        const contactSection = document.getElementById('contact');
        if (contactSection) {
          const rect = contactSection.getBoundingClientRect();
          // Check if mouse is within boundaries
          const isOverContact =
            mouse.y >= rect.top &&
            mouse.y <= rect.bottom &&
            mouse.x >= rect.left &&
            mouse.x <= rect.right;

          const targetTx = isOverContact ? ((mouse.x - rect.left) / rect.width - 0.5) : 0;
          const targetTy = isOverContact ? ((mouse.y - rect.top) / rect.height - 0.5) : 0;

          // Add these parameters to window or context for mecha sentinels
          (window as any).contactMouseX = targetTx;
          (window as any).contactMouseY = targetTy;

          const currentTiltX = (window as any).contactTiltX || 0;
          const currentTiltY = (window as any).contactTiltY || 0;

          const nextTiltX = lerp(currentTiltX, targetTx, 0.08);
          const nextTiltY = lerp(currentTiltY, targetTy, 0.08);

          (window as any).contactTiltX = nextTiltX;
          (window as any).contactTiltY = nextTiltY;

          leftPanel.style.transform = `perspective(1000px) rotateX(${nextTiltY * -6}deg) rotateY(${nextTiltX * 6}deg) translate3d(0,0,0)`;
        }
      }

      animId = requestAnimationFrame(centralRenderLoop);
    };

    animId = requestAnimationFrame(centralRenderLoop);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('mouseover', onMouseOver);
      document.removeEventListener('mouseout', onMouseOut);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <>
      <div ref={cursorGlowRef} className="cursor-glow desktop-only" id="cursorGlow"></div>
      <div ref={cursorDotRef} className="cursor-dot desktop-only" id="cursorDot"></div>
      {[1, 2, 3].map((val, idx) => (
        <div
          key={val}
          ref={(el) => {
            trailRefs.current[idx] = el;
          }}
          className="cursor-trail desktop-only"
          id={`trail-${val}`}
        ></div>
      ))}
    </>
  );
}
