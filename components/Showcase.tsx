'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMagneticButton } from '@/lib/useMagneticButton';

interface Project {
  index: string;
  color: string;
  glow: string;
  url: string;
  image: string;
  title1: string;
  title2: string;
  title3?: string;
  tech: string;
  type: string;
  year: string;
  resolution: string;
  scanId: string;
}

const projects: Project[] = [
  {
    index: "01",
    color: "#2D1B22",
    glow: "233,175,175",
    url: "https://self-care-dz.netlify.app/",
    image: "/assets/p1.jpg",
    title1: "SELF",
    title2: "CARE",
    title3: "DZ",
    tech: "3D DESIGN + E-COMMERCE",
    type: "Organic Wellness",
    year: "2026",
    resolution: "4K",
    scanId: "DZ_001",
  },
  {
    index: "02",
    color: "#0A1410",
    glow: "24,38,31",
    url: "https://palais-atlas-hotel.netlify.app/",
    image: "/assets/p2.jpg",
    title1: "PALAIS",
    title2: "ATLAS",
    tech: "REACT + NEXT.JS",
    type: "Luxury Hospitality",
    year: "2026",
    resolution: "4K",
    scanId: "DZ_002",
  },
  {
    index: "03",
    color: "#2D1C1B",
    glow: "195,82,55",
    url: "https://cofestore.netlify.app/",
    image: "/assets/p3.jpg",
    title1: "BREW",
    title2: "& BLISS",
    tech: "REACT + SHADERS",
    type: "Coffee Experience",
    year: "2026",
    resolution: "4K",
    scanId: "DZ_003",
  },
  {
    index: "04",
    color: "#120E08",
    glow: "212,175,55",
    url: "https://regency-watch-store.netlify.app/",
    image: "/assets/p4.jpg",
    title1: "REGENCY",
    title2: "WATCH",
    tech: "WEBGL + REACT",
    type: "High-End Horology",
    year: "2025",
    resolution: "4K",
    scanId: "DZ_004",
  }
];

export default function Showcase() {
  const [currIndex, setCurrIndex] = useState('01');
  const [ghostIndex, setGhostIndex] = useState('01');
  const panelsRef = useRef<HTMLDivElement>(null);
  const magnetic = useMagneticButton();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const fsPanels = gsap.utils.toArray('.fs-panel');

    if (!fsPanels.length) return;

    // 1. Initialise backgrounds, spotlights & glow variables
    fsPanels.forEach((p: any) => {
      const bg = p.querySelector('.panel-bg');
      const spotlight = p.querySelector('.panel-spotlight');
      if (bg) {
        gsap.set(bg, { backgroundColor: p.dataset.color || '#0B0B0C' });
      }
      if (spotlight && p.dataset.glow) {
        spotlight.style.setProperty('--glow-color', p.dataset.glow);
        gsap.set(spotlight, { left: '50%', top: '50%' });
      }
    });

    // 2. HUD view indicator and labels fade triggers
    const hudTrigger = ScrollTrigger.create({
      trigger: '#work',
      start: 'top 50%',
      end: 'bottom 50%',
      onEnter: () => {
        document.getElementById('projectIndicator')?.classList.add('visible');
        document.querySelectorAll('.showcase-side-label').forEach((el) => el.classList.add('visible'));
      },
      onLeave: () => {
        document.getElementById('projectIndicator')?.classList.remove('visible');
        document.querySelectorAll('.showcase-side-label').forEach((el) => el.classList.remove('visible'));
      },
      onEnterBack: () => {
        document.getElementById('projectIndicator')?.classList.add('visible');
        document.querySelectorAll('.showcase-side-label').forEach((el) => el.classList.add('visible'));
      },
      onLeaveBack: () => {
        document.getElementById('projectIndicator')?.classList.remove('visible');
        document.querySelectorAll('.showcase-side-label').forEach((el) => el.classList.remove('visible'));
      }
    });

    // Set indicator change with glitch transition effect
    const setIndicator = (num: number, dir: number) => {
      const idxStr = String(num).padStart(2, '0');
      
      const currentEl = document.getElementById('indicatorCurrent');
      if (currentEl) {
        gsap.to(currentEl, {
          opacity: 0,
          y: dir * -15,
          duration: 0.2,
          onComplete: () => {
            setCurrIndex(idxStr);
            gsap.to(currentEl, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' });
          }
        });
      }

      const ghostEl = document.getElementById('indicatorGhost');
      if (ghostEl) {
        gsap.to(ghostEl, {
          opacity: 0,
          scale: 0.7,
          rotate: dir * -12,
          duration: 0.2,
          onComplete: () => {
            setGhostIndex(idxStr);
            gsap.to(ghostEl, { opacity: 1, scale: 1, rotate: 0, duration: 0.5, ease: 'back.out(1.5)' });
          }
        });
      }

      const container = panelsRef.current;
      if (container) {
        container.classList.add('glitch-transition');
        setTimeout(() => {
          container.classList.remove('glitch-transition');
        }, 500);
      }
    };

    // 3. Scroll Velocity Skew for panel titles
    const skewProxy = { skew: 0 };
    const clampSkew = gsap.utils.clamp(-6, 6);

    const skewTrigger = ScrollTrigger.create({
      trigger: '#work',
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        const skew = clampSkew(self.getVelocity() / -350);
        if (Math.abs(skew) > Math.abs(skewProxy.skew)) {
          skewProxy.skew = skew;
          gsap.to(skewProxy, {
            skew: 0,
            duration: 0.8,
            ease: 'power3.out',
            overwrite: 'auto',
            onUpdate: () => {
              fsPanels.forEach((panel: any) => {
                if (panel.classList.contains('active')) {
                  const title = panel.querySelector('.panel-title');
                  if (title) gsap.set(title, { skewY: skewProxy.skew, force3D: true });
                }
              });
            }
          });
        }
      }
    });

    const triggerInstances: ScrollTrigger[] = [];

    // 4. Per-panel ScrollTriggers
    fsPanels.forEach((panel: any, i) => {
      const words = panel.querySelectorAll('.title-word');
      const bg = panel.querySelector('.panel-bg');
      const title = panel.querySelector('.panel-title');
      const frameWrapper = panel.querySelector('.panel-frame-wrapper');
      const techLabels = panel.querySelectorAll('.technical-label, .frame-hud');

      const trigger = ScrollTrigger.create({
        trigger: panel,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => {
          panel.classList.add('active');
          setIndicator(i + 1, 1);
          gsap.to(words, { y: 0, duration: 1.1, ease: 'power4.out', stagger: 0.06, overwrite: 'auto' });

          const color = panel.dataset.color || '#0B0B0C';
          gsap.to(document.body, { '--bg-main': color, '--text-main': '#f4f1ea', duration: 0.8 });

          gsap.fromTo(techLabels,
            { opacity: 0, y: 15 },
            { opacity: 1, y: 0, duration: 0.6, stagger: 0.15, ease: 'power2.out', delay: 0.4, overwrite: 'auto' }
          );
        },
        onLeave: () => {
          panel.classList.remove('active');
          gsap.to(words, { y: '110%', duration: 0.6, ease: 'power3.in', stagger: 0.04, overwrite: 'auto' });
          gsap.to(techLabels, { opacity: 0, y: 15, duration: 0.4, ease: 'power2.in', overwrite: 'auto' });
        },
        onEnterBack: () => {
          panel.classList.add('active');
          setIndicator(i + 1, -1);
          gsap.to(words, { y: 0, duration: 1.1, ease: 'power4.out', stagger: 0.06, overwrite: 'auto' });

          const color = panel.dataset.color || '#0B0B0C';
          gsap.to(document.body, { '--bg-main': color, '--text-main': '#f4f1ea', duration: 0.8 });

          gsap.fromTo(techLabels,
            { opacity: 0, y: 15 },
            { opacity: 1, y: 0, duration: 0.6, stagger: 0.15, ease: 'power2.out', delay: 0.4, overwrite: 'auto' }
          );
        },
        onLeaveBack: () => {
          panel.classList.remove('active');
          gsap.to(words, { y: '110%', duration: 0.6, ease: 'power3.in', stagger: 0.04, overwrite: 'auto' });
          gsap.to(techLabels, { opacity: 0, y: 15, duration: 0.4, ease: 'power2.in', overwrite: 'auto' });

          if (i === 0) {
            gsap.to(document.body, { '--bg-main': '#f4f1ea', '--text-main': '#1a1a1a', duration: 0.8 });
          }
        }
      });
      triggerInstances.push(trigger);

      // Horizontal parallax for titles vs vertical for images
      if (title && frameWrapper) {
        const titlePar = gsap.fromTo(title,
          { xPercent: -20 },
          {
            xPercent: 20,
            ease: 'none',
            scrollTrigger: { trigger: panel, start: 'top bottom', end: 'bottom top', scrub: true }
          }
        );
        const framePar = gsap.fromTo(frameWrapper,
          { yPercent: -15 },
          {
            yPercent: 15,
            ease: 'none',
            scrollTrigger: { trigger: panel, start: 'top bottom', end: 'bottom top', scrub: true }
          }
        );
      }

      // Curtain slide-up reveal
      if (bg && i > 0) {
        gsap.fromTo(bg,
          { yPercent: 100 },
          {
            yPercent: 0,
            ease: 'power2.out',
            scrollTrigger: { trigger: panel, start: 'top bottom', end: 'top top', scrub: 0.8 }
          }
        );
      }
    });

    // 5. Scroll-triggered entry animations via IntersectionObserver
    const entryObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('panel-entered');
          }
        });
      },
      { threshold: 0.15 }
    );
    fsPanels.forEach((p: any) => entryObserver.observe(p));

    // 6. Scroll snapping — disabled on mobile (<768px) where panels are compact stacked cards
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    if (!isMobile) {
      const snapTrigger = ScrollTrigger.create({
        trigger: '#work',
        start: 'top top',
        end: () => `+=${fsPanels.length * window.innerHeight}`,
        snap: {
          snapTo: 1 / (fsPanels.length - 1),
          duration: { min: 0.5, max: 0.8 },
          ease: 'power3.inOut',
          delay: 0.05
        }
      });
      triggerInstances.push(snapTrigger);
    }

    // 6. Interactive Viewfinder spotlight follow, proximity brackets & 3D tilt
    const cleanups: (() => void)[] = [];
    if (!isTouch) {
      document.querySelectorAll('.viewfinder').forEach((frame: any) => {
        const panel = frame.closest('.fs-panel');
        const spotlight = panel ? panel.querySelector('.panel-spotlight') : null;
        if (!panel) return;

        const onMouseMove = (e: MouseEvent) => {
          const rect = panel.getBoundingClientRect();
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;

          if (spotlight) {
            gsap.to(spotlight, { left: mx, top: my, duration: 0.8, ease: 'power2.out' });
          }

          // Bracket proximity checking
          const fRect = frame.getBoundingClientRect();
          const fx = fRect.left + fRect.width / 2;
          const fy = fRect.top + fRect.height / 2;
          const dist = Math.hypot(e.clientX - fx, e.clientY - fy);

          if (dist < 320) {
            frame.classList.add('near');
          } else {
            frame.classList.remove('near');
          }

          // 3D Card tilt
          const rx = ((e.clientY - rect.top - rect.height / 2) / (rect.height / 2)) * -4.5;
          const ry = ((e.clientX - rect.left - rect.width / 2) / (rect.width / 2)) * 4.5;
          gsap.to(frame, { rotateX: rx, rotateY: ry, transformPerspective: 1000, duration: 0.6, ease: 'power2.out' });
        };

        const onMouseLeave = () => {
          frame.classList.remove('near');
          gsap.to(frame, { rotateX: 0, rotateY: 0, duration: 1, ease: 'elastic.out(1, 0.4)' });
          if (spotlight) {
            gsap.to(spotlight, { left: '50%', top: '50%', duration: 1.5, ease: 'power2.out' });
          }
        };

        panel.addEventListener('mousemove', onMouseMove);
        panel.addEventListener('mouseleave', onMouseLeave);
        cleanups.push(() => {
          panel.removeEventListener('mousemove', onMouseMove);
          panel.removeEventListener('mouseleave', onMouseLeave);
        });
      });
    }

    return () => {
      hudTrigger.kill();
      skewTrigger.kill();
      triggerInstances.forEach((t) => t.kill());
      entryObserver.disconnect();
      cleanups.forEach((c) => c());
    };
  }, []);

  return (
    <section className="work-section" id="work">
      <div className="showcase-grain" aria-hidden="true"></div>
      <div className="showcase-scanlines" aria-hidden="true"></div>

      {/* Fixed Progress Indicator */}
      <div className="project-indicator" id="projectIndicator" aria-live="polite">
        <span className="indicator-ghost" id="indicatorGhost">
          {ghostIndex}
        </span>
        <span className="indicator-current" id="indicatorCurrent">
          {currIndex}
        </span>
        <span className="indicator-sep">/</span>
        <span className="indicator-total">04</span>
      </div>

      {/* Fixed Side Labels */}
      <div className="showcase-side-label left" aria-hidden="true">SELECTED_WORKS — DZ.PALM</div>
      <div className="showcase-side-label right" aria-hidden="true">SCROLL_TO_EXPLORE ↓</div>

      <div ref={panelsRef} className="showcase-panels" id="showcasePanels">
        {projects.map((proj) => (
          <div
            key={proj.index}
            className="fs-panel"
            data-index={proj.index}
            data-color={proj.color}
            data-glow={proj.glow}
            data-url={proj.url}
          >
            <div className="panel-bg"></div>
            <div className="panel-spotlight" aria-hidden="true"></div>

            <div className="panel-hud tl" aria-hidden="true">[PROJECT_ID: DZ_ARCHIVE]</div>
            <div className="panel-hud tr" aria-hidden="true">[SECTOR: PREMIUM_LAB]</div>
            <div className="panel-hud bl" aria-hidden="true">[SIGNAL: STABLE // SYNC: ACTIVE]</div>
            <div className="panel-hud br" aria-hidden="true">[STACK: GSAP.WEBGL.NEXT]</div>

            <div className="panel-content">
              <h2 className="panel-title" aria-label={proj.title1 + ' ' + proj.title2}>
                <span className="title-line">
                  <span className="title-word">{proj.title1}</span>
                </span>
                <span className="title-line">
                  <span className="title-word">{proj.title2}</span>
                </span>
                {proj.title3 && (
                  <span className="title-line">
                    <span className="title-word title-outline">{proj.title3}</span>
                  </span>
                )}
              </h2>

              <div className="technical-label label-left">
                TYPE: <span className="orange-bracket">[</span>{proj.type}<span className="orange-bracket">]</span>
              </div>
              <div className="technical-label label-right">
                BUILD: <span className="orange-bracket">[</span>V1.0.26<span className="orange-bracket">]</span>
              </div>

              {/* MOBILE OVERFLOW RULE: Do not add fixed-width elements
                  (badges, labels, status indicators) inside .panel-frame
                  without a max-width: calc(100vw - Xpx) constraint.
                  All absolute-positioned children must respect overflow: hidden
                  set at the 768px CSS breakpoint. If you add a new element
                  to this card's title bar, ensure it has overflow handling. */}
              <div className="panel-frame-wrapper">
                <div className="panel-frame tilt-frame viewfinder" data-index={proj.index}>
                  <div className="panel-canvas-container" id={`canvas-p${proj.index}`}>
                    <img className="cinematic-image" src={proj.image} alt={proj.title1} />
                    <div className="material-scanner"></div>
                    <div className="hud-overlay">
                      <span>[ RESOLUTION: {proj.resolution} ]</span>
                      <span>[ SYSTEM_LINK: ACTIVE ]</span>
                      <span>[ SCAN_ID: {proj.scanId} ]</span>
                    </div>
                  </div>
                  <div className="frame-hud top-left">FILE_{proj.scanId}</div>
                  <div className="frame-hud top-right">SYSTEM: LIVE</div>
                  <div className="vf-bracket vf-tl"></div>
                  <div className="vf-bracket vf-tr"></div>
                  <div className="vf-bracket vf-bl"></div>
                  <div className="vf-bracket vf-br"></div>
                </div>
                <a
                  href={proj.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="explore-btn magnetic-item"
                  aria-label={`Explore ${proj.title1}`}
                  {...magnetic}
                >
                  <span className="explore-fill"></span>
                  <span className="explore-label">EXPLORE_SYSTEM</span>
                  <span className="explore-arrow">↗</span>
                </a>
              </div>

              <div className="panel-meta">
                <span className="panel-tech">{proj.tech}</span>
                <span className="panel-year">{proj.year}</span>
                <span className="panel-type">{proj.type}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
