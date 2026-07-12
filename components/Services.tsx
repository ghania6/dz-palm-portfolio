'use client';

import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useMagneticButton } from '@/lib/useMagneticButton';

export default function Services() {
  const magnetic = useMagneticButton();
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const cards = gsap.utils.toArray('.svc-card');
    cards.forEach((card: any) => {
      ScrollTrigger.create({
        trigger: card,
        start: "top 85%",
        onEnter: () => {
          gsap.fromTo(card, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', overwrite: "auto" });
        },
        once: true
      });
    });
  }, []);

  return (
    <section className="services-section section-padding" id="services" aria-label="Services">
      <div className="services-grain" aria-hidden="true"></div>
      <div className="services-scanlines" aria-hidden="true"></div>

      <div className="bg-code-layer code-font tech-element" aria-hidden="true"
        style={{ top: '8%', left: '3%', textAlign: 'left', fontSize: 'clamp(0.55rem, 1.1vw, 0.85rem)' }}>
        // MODULE_REGISTRY: DZ_PALM.SERVICES<br />import {'{ deliver }'} from &apos;@dz/core&apos;;<br />const scope = &apos;GLOBAL&apos;;<br />deliver(scope);
      </div>
      <div className="bg-code-layer code-font tech-element" aria-hidden="true"
        style={{ bottom: '10%', right: '3%', textAlign: 'right', fontSize: 'clamp(0.55rem, 1.1vw, 0.85rem)' }}>
        [WARNING] high aesthetic load detected<br />// PAYLOAD: MAXIMUM<br />assert(quality === Infinity);<br />// v1.0.24 — PROD
      </div>

      <div className="hud-coords hud-top-right tech-element" style={{ position: 'absolute' }}>MODULE_COUNT: 04</div>
      <div className="section-vertical-text left-vertical tech-element">STACK: DZ.PALM.SERVICES</div>
      <div className="section-vertical-text right-vertical tech-element">BUILD: PROD_2026.07</div>

      <div className="services-header">
        <div className="services-label-row">
          <span className="services-eyebrow tech-element">// SECTION_03 — CAPABILITY_MATRIX</span>
        </div>
        <h2 className="services-headline">
          <span className="services-headline-solid">SERV</span>
          <span className="services-headline-outline">ICES_</span>
          <span className="services-blink-cursor" aria-hidden="true"></span>
        </h2>
        <p className="services-subhead">&gt; MODULES LOADED: 04 &nbsp;|&nbsp; STATUS: OPERATIONAL &nbsp;|&nbsp; NODE: ALGIERS_GLOBAL</p>
      </div>

      <div className="services-grid">
        {/* Card 01: Web Dev */}
        <div className="svc-card gs-reveal" id="svc-01">
          <div className="ide-topbar">
            <span className="ide-dot dot-red"></span>
            <span className="ide-dot dot-yellow"></span>
            <span className="ide-dot dot-green"></span>
            <span className="ide-filename">WEB_DEV.sys</span>
            <span className="ide-system-light"><span className="pulsating-dot"></span></span>
          </div>
          <div className="svc-card-body">
            <div className="ide-scan-line"></div>
            <div className="scan-texture"></div>
            <div className="svc-index-tag">01</div>
            <h3 className="svc-title">WEB DEVELOPMENT<br />&amp; DESIGN</h3>
            <div className="svc-status-line">&gt; STATUS: <span className="svc-status-active">ACTIVE</span></div>
            <p className="svc-desc">Full custom builds — React, Next.js, responsive architecture, and obsessive performance at every layer.</p>
            <div className="svc-tags">
              <span className="svc-tag">[REACT]</span>
              <span className="svc-tag">[NEXT.JS]</span>
              <span className="svc-tag">[PERF++]</span>
            </div>
            <a href="#contact" className="svc-cta magnetic-item haptic-btn" aria-label="Get Web Development service" {...magnetic}>
              <span className="svc-cta-fill"></span>
              <span className="svc-cta-label"><span className="code-symbol">{'{'}</span> INITIATE_PROJECT <span className="code-symbol">{'}'}</span></span>
              <span className="svc-cta-arrow">↗</span>
            </a>
          </div>
        </div>

        {/* Card 02: SEO */}
        <div className="svc-card gs-reveal" id="svc-02">
          <div className="ide-topbar">
            <span className="ide-dot dot-red"></span>
            <span className="ide-dot dot-yellow"></span>
            <span className="ide-dot dot-green"></span>
            <span className="ide-filename">SEO_ENGINE.sys</span>
            <span className="ide-system-light"><span className="pulsating-dot"></span></span>
          </div>
          <div className="svc-card-body">
            <div className="ide-scan-line"></div>
            <div className="scan-texture"></div>
            <div className="svc-index-tag">02</div>
            <h3 className="svc-title">SEARCH ENGINE<br />OPTIMIZATION</h3>
            <div className="svc-status-line">&gt; STATUS: <span className="svc-status-active">ACTIVE</span></div>
            <p className="svc-desc">Technical audits, structured data, content velocity — engineered to rank, built to convert.</p>
            <div className="svc-tags">
              <span className="svc-tag">[TECHNICAL]</span>
              <span className="svc-tag">[CONTENT]</span>
              <span className="svc-tag">[RANK↑]</span>
            </div>
            <a href="#contact" className="svc-cta magnetic-item haptic-btn" aria-label="Get SEO service" {...magnetic}>
              <span className="svc-cta-fill"></span>
              <span className="svc-cta-label"><span className="code-symbol">{'{'}</span> INITIATE_PROJECT <span className="code-symbol">{'}'}</span></span>
              <span className="svc-cta-arrow">↗</span>
            </a>
          </div>
        </div>

        {/* Card 03: Chatbots */}
        <div className="svc-card gs-reveal" id="svc-03">
          <div className="ide-topbar">
            <span className="ide-dot dot-red"></span>
            <span className="ide-dot dot-yellow"></span>
            <span className="ide-dot dot-green"></span>
            <span className="ide-filename">CHATBOT_CORE.sys</span>
            <span className="ide-system-light"><span className="pulsating-dot"></span></span>
          </div>
          <div className="svc-card-body">
            <div className="ide-scan-line"></div>
            <div className="scan-texture"></div>
            <div className="svc-index-tag">03</div>
            <h3 className="svc-title">CHATBOT<br />INTEGRATION</h3>
            <div className="svc-status-line">&gt; STATUS: <span className="svc-status-active">ACTIVE</span></div>
            <p className="svc-desc">AI-powered support and sales bots embedded directly into your client-facing infrastructure.</p>
            <div className="svc-tags">
              <span className="svc-tag">[AI]</span>
              <span className="svc-tag">[SUPPORT]</span>
              <span className="svc-tag">[SALES↑]</span>
            </div>
            <a href="#contact" className="svc-cta magnetic-item haptic-btn" aria-label="Get Chatbot Integration service" {...magnetic}>
              <span className="svc-cta-fill"></span>
              <span className="svc-cta-label"><span className="code-symbol">{'{'}</span> INITIATE_PROJECT <span className="code-symbol">{'}'}</span></span>
              <span className="svc-cta-arrow">↗</span>
            </a>
          </div>
        </div>

        {/* Card 04: AI Workflows (LOCKED) */}
        <div className="svc-card svc-card--locked gs-reveal" id="svc-04" aria-label="AI Workflows — Coming Soon">
          <div className="ide-topbar ide-topbar--locked">
            <span className="ide-dot dot-red"></span>
            <span className="ide-dot dot-yellow"></span>
            <span className="ide-dot dot-green" style={{ opacity: 0.3 }}></span>
            <span className="ide-filename" style={{ opacity: 0.5 }}>AI_WORKFLOWS.sys</span>
            <span className="svc-locked-tag" aria-hidden="true">[LOCKED]</span>
            <span className="ide-system-light" style={{ opacity: 0.3 }}><span className="pulsating-dot"></span></span>
          </div>
          <div className="svc-card-body svc-card-body--locked">
            <div className="svc-locked-scanlines" aria-hidden="true"></div>
            <div className="svc-index-tag svc-index-tag--locked">04</div>
            <h3 className="svc-title svc-title--locked">AI WORKFLOWS<br />&amp; AUTOMATIONS</h3>
            <div className="svc-status-line">&gt; STATUS: <span className="svc-status-compiling">COMPILING...</span></div>
            <p className="svc-desc svc-desc--locked">Next-generation autonomous workflows and process automations, currently in deep compilation.</p>
            <div className="svc-tags">
              <span className="svc-tag svc-tag--locked">[AI_WORKFLOWS]</span>
              <span className="svc-tag svc-tag--locked">[AUTOMATION]</span>
            </div>
            <div className="svc-coming-soon" aria-label="Coming Soon">
              <span className="svc-padlock" aria-hidden="true">🔒</span>
              <span className="svc-coming-text">COMING_SOON</span>
            </div>
          </div>
        </div>
      </div>

      <div className="section-end-comment tech-element">// [ END SECTION: SERVICES ] — dz_palm.core v1.0.24</div>
    </section>
  );
}
