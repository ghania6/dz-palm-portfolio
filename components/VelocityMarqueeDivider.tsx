'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

export default function VelocityMarqueeDivider() {
  useEffect(() => {
    const isMobileSize = window.innerWidth < 640;

    const marqueeTween = gsap.to('.marquee-item', {
      xPercent: -100,
      repeat: -1,
      duration: isMobileSize ? 18 : 10,
      ease: "none"
    });

    const items = document.querySelectorAll('.marquee-item');
    items.forEach((item: any) => {
      item._marqueeTween = marqueeTween;
    });

    return () => {
      marqueeTween.kill();
    };
  }, []);

  const icons = [
    "html5/html5-original.svg",
    "css3/css3-original.svg",
    "javascript/javascript-original.svg",
    "typescript/typescript-original.svg",
    "react/react-original.svg",
    "nextjs/nextjs-original.svg",
    "threejs/threejs-original.svg"
  ];

  return (
    <section className="marquee-divider" aria-hidden="true">
      <div className="marquee-wrapper">
        {[1, 2, 3, 4].map((val) => (
          <div key={val} className="marquee-item">
            {icons.map((icon, idx) => (
              <img
                key={idx}
                src={`https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${icon}`}
                alt={icon.split('/')[0]}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
