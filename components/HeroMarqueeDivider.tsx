'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export default function HeroMarqueeDivider() {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const isMobileSize = window.innerWidth < 640;

    // Linear continuous sliding
    const heroMarqueeTween = gsap.to('.hero-marquee-item', {
      xPercent: -100,
      repeat: -1,
      duration: isMobileSize ? 35 : 20,
      ease: "none"
    });

    // Make the GSAP instance accessible globally for speed tweaking in CustomCursor
    const items = document.querySelectorAll('.hero-marquee-item');
    items.forEach((item: any) => {
      item._marqueeTween = heroMarqueeTween;
    });

    // Parallax Entrance scroll trigger
    const scrollTriggerInstance = ScrollTrigger.create({
      trigger: containerRef.current,
      start: "top bottom",
      end: "bottom top",
      scrub: true,
      animation: gsap.from(wrapperRef.current, { y: 100, scale: 0.95, ease: 'none' })
    });

    return () => {
      heroMarqueeTween.kill();
      scrollTriggerInstance.kill();
    };
  }, []);

  return (
    <section ref={containerRef} className="hero-marquee-divider" aria-hidden="true">
      <div className="jagged-top"></div>
      <div ref={wrapperRef} className="hero-marquee-wrapper">
        {[1, 2, 3].map((val) => (
          <div key={val} className="hero-marquee-item">
            CULTURE & CODE ✦ DIGITAL CRAFTSMANSHIP ✦ PREMIUM EXPERIENCES ✦ GLOBAL REACH ✦&nbsp;
          </div>
        ))}
      </div>
      <div className="jagged-bottom"></div>
    </section>
  );
}
