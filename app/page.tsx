'use client';

import { useState, useEffect } from 'react';
import Preloader from '@/components/Preloader';
import CustomCursor from '@/components/CustomCursor';
import Header from '@/components/Header';
import SmoothScrollWrapper from '@/components/SmoothScrollWrapper';
import Hero from '@/components/Hero';
import HeroMarqueeDivider from '@/components/HeroMarqueeDivider';
import Founders from '@/components/Founders';
import Services from '@/components/Services';
import PricingPreview from '@/components/PricingPreview';
import VelocityMarqueeDivider from '@/components/VelocityMarqueeDivider';
import Showcase from '@/components/Showcase';
import Contact from '@/components/Contact';
import ClientPortalModal from '@/components/ClientPortalModal';

export default function HomePage() {
  const [preloaderOpen, setPreloaderOpen] = useState(true);
  const [portalOpen, setPortalOpen] = useState(false);

  // Expose portal opener globally so ClientPortalModal login param checking can trigger it
  useEffect(() => {
    (window as any).triggerPortalOpen = () => {
      setPortalOpen(true);
    };
    return () => {
      (window as any).triggerPortalOpen = undefined;
    };
  }, []);

  return (
    <div className="theme-sand">
      <div className="film-grain-overlay"></div>

      {/* SCROLL PROGRESS BAR */}
      <div id="scroll-progress"></div>

      {/* SVG FILTERS */}
      <svg style={{ display: 'none' }}>
        <defs>
          <filter id="grain-filter">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={3} stitchTiles="stitch" />
            <feColorMatrix type="matrix" values="1 0 0 0 0, 0 1 0 0 0, 0 0 1 0 0, 0 0 0 0.15 0" />
          </filter>
          {/* RISOGRAPH GLITCH FILTER */}
          <filter id="risograph-glitch" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={2} result="noise" />
            <feColorMatrix
              type="matrix"
              values="1 0 0 0 0  0 0.2 0 0 0  0 0 0.8 0 0  0 0 0 3 0"
              in="noise"
              result="coloredNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="coloredNoise"
              scale={8}
              xChannelSelector="R"
              yChannelSelector="G"
              result="displaced"
            />
            <feBlend mode="screen" in="SourceGraphic" in2="displaced" />
          </filter>
          {/* PALM LIQUID RIPPLE FILTER */}
          <filter id="palm-ripple-filter" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence
              id="palmRippleTurbulence"
              type="turbulence"
              baseFrequency="0.005 0.005"
              numOctaves={1}
              seed={5}
              result="noise"
            />
            <feDisplacementMap
              id="palmRippleMap"
              in="SourceGraphic"
              in2="noise"
              scale={10}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* PRELOADER */}
      {preloaderOpen && (
        <Preloader onComplete={() => setPreloaderOpen(false)} />
      )}

      {/* CUSTOM CURSOR */}
      <CustomCursor />

      {/* HUD HEADER */}
      <Header />

      <SmoothScrollWrapper>
        <main id="smooth-wrapper">
          <div id="smooth-content">
            {/* HERO SECTION */}
            <Hero
              preloaderOpen={preloaderOpen}
              onClientPortalClick={() => setPortalOpen(true)}
            />

            {/* MARQUEE DIVIDER */}
            <HeroMarqueeDivider />

            {/* FOUNDERS SECTION */}
            <Founders />

            {/* SERVICES SECTION */}
            <Services />

            {/* PRICING PREVIEW */}
            <PricingPreview />

            {/* VELOCITY MARQUEE */}
            <VelocityMarqueeDivider />

            {/* SHOWCASE SECTION */}
            <Showcase />

            {/* CONTACT SECTION */}
            <Contact />
          </div>
        </main>
      </SmoothScrollWrapper>

      {/* CLIENT PORTAL MODAL */}
      <ClientPortalModal
        isOpen={portalOpen}
        onClose={() => setPortalOpen(false)}
      />
    </div>
  );
}
