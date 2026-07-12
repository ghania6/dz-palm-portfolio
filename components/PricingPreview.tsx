'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useMagneticButton } from '@/lib/useMagneticButton';

export default function PricingPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chipsContainerRef = useRef<HTMLDivElement>(null);
  const magnetic = useMagneticButton();

  // Matrix rain effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const handleResize = () => {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener('resize', handleResize);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 640;
    const numGlyphs = isMobile ? 8 : 18;
    const glyphs: Array<{
      x: number;
      y: number;
      vy: number;
      fontSize: number;
      opacity: number;
    }> = [];

    for (let i = 0; i < numGlyphs; i++) {
      glyphs.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vy: 0.25 + Math.random() * 0.45,
        fontSize: Math.floor(12 + Math.random() * 9),
        opacity: 0.04 + Math.random() * 0.08,
      });
    }

    let isVisible = true;
    let animationFrameId = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      glyphs.forEach((g) => {
        const flicker = Math.random() > 0.98 ? 0.02 + Math.random() * 0.04 : 0;
        const currentOpacity = Math.max(
          0.01,
          isVisible ? g.opacity - flicker : (g.opacity - flicker) * 0.5
        );

        ctx.fillStyle = `rgba(62, 207, 142, ${currentOpacity})`;
        ctx.font = `bold ${g.fontSize}px monospace`;
        ctx.fillText('$', g.x, g.y);

        if (!prefersReducedMotion) {
          g.y += g.vy;
          if (g.y > height + 20) {
            g.y = -20;
            g.x = Math.random() * width;
          }
        }
      });

      if (!prefersReducedMotion && isVisible) {
        animationFrameId = requestAnimationFrame(draw);
      }
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isVisible = entry.isIntersecting;
            if (isVisible) {
              if (!animationFrameId && !prefersReducedMotion) {
                draw();
              }
            } else {
              if (animationFrameId) {
                cancelAnimationFrame(animationFrameId);
                animationFrameId = 0;
              }
            }
          });
        },
        { threshold: 0.05 }
      );
      observer.observe(canvas);

      return () => {
        observer.disconnect();
        window.removeEventListener('resize', handleResize);
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
      };
    } else {
      draw();
      return () => {
        window.removeEventListener('resize', handleResize);
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
      };
    }
  }, []);

  // Dollar burst hover effect
  useEffect(() => {
    const container = chipsContainerRef.current;
    if (!container) return;

    const chips = container.querySelectorAll('.pricing-preview-chip');
    const handlers: Array<{ el: Element; handler: (e: Event) => void }> = [];

    chips.forEach((chip) => {
      const handleMouseEnter = (e: Event) => {
        const mouseEvent = e as MouseEvent;
        const numParticles = 4;
        for (let i = 0; i < numParticles; i++) {
          const particle = document.createElement('span');
          particle.className = 'dollar-particle';
          particle.textContent = '$';
          document.body.appendChild(particle);

          const px = mouseEvent.pageX;
          const py = mouseEvent.pageY;

          gsap.set(particle, {
            left: px,
            top: py,
            scale: 0.5,
            opacity: 1,
          });

          const angle = (Math.PI * 2 * i) / numParticles + (Math.random() - 0.5) * 0.5;
          const radius = 35 + Math.random() * 20;
          const tx = Math.cos(angle) * radius;
          const ty = Math.sin(angle) * radius;

          gsap.to(particle, {
            x: tx,
            y: ty,
            scale: 1.4,
            opacity: 0,
            duration: 0.65,
            ease: 'power2.out',
            onComplete: () => particle.remove(),
          });
        }
      };

      chip.addEventListener('mouseenter', handleMouseEnter);
      handlers.push({ el: chip, handler: handleMouseEnter });
    });

    return () => {
      handlers.forEach(({ el, handler }) => {
        el.removeEventListener('mouseenter', handler);
      });
    };
  }, []);

  return (
    <section className="pricing-preview-section section-padding" id="pricing-preview" aria-label="Pricing Preview">
      <div className="pricing-preview-grain" aria-hidden="true"></div>
      <div className="pricing-preview-scanlines" aria-hidden="true"></div>

      <div className="pricing-preview-card pricing-container">
        <canvas ref={canvasRef} id="teaserMatrixCanvas" className="teaser-matrix-canvas" aria-hidden="true"></canvas>
        <div className="pricing-preview-scrim" aria-hidden="true"></div>

        <div className="pricing-preview-content" style={{ position: 'relative', zIndex: 3 }}>
          <div className="pricing-eyebrow-row" style={{ justifyContent: 'center', marginBottom: 'var(--space-s)' }}>
            <span className="pricing-eyebrow tech-element">// SECTION_04 — PRICE_MATRIX</span>
          </div>

          <h2 className="pricing-headline" style={{ justifyContent: 'center', fontSize: 'clamp(3rem, 8vw, 6.5rem)', marginBottom: 'var(--space-m)' }}>
            <span className="pricing-hl-solid">PRICING_</span>
            <span className="pricing-blink-cur" aria-hidden="true"></span>
          </h2>

          <p className="pricing-subhead" style={{ marginBottom: 'var(--space-l)', color: 'rgba(244, 241, 234, 0.45)', textAlign: 'center' }}>
            &gt; LOADED BASE CONFIGURATIONS FOR QUICK DEPLOYMENT
          </p>

          <div ref={chipsContainerRef} className="pricing-preview-chips">
            <div className="svc-tag pricing-preview-chip" data-chip-index="0">
              [ SEO: FROM $250 ]
            </div>
            <div className="svc-tag pricing-preview-chip" data-chip-index="1">
              [ CHATBOT: FROM $400 ]
            </div>
            <div className="svc-tag pricing-preview-chip" data-chip-index="2">
              [ WEBSITE: FROM $300 ]
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-xl)' }}>
            <a href="/pricing" className="calc-cta pricing-preview-cta magnetic-item haptic-btn" aria-label="View full pricing configurator" {...magnetic}>
              <span className="svc-cta-fill"></span>
              <span className="calc-cta-label">
                <span className="code-symbol">{'{'}</span> VIEW_FULL_PRICING <span>→</span> <span className="code-symbol">{'}'}</span>
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
