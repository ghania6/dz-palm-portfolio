'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import CustomCursor from '@/components/CustomCursor';
import SmoothScrollWrapper from '@/components/SmoothScrollWrapper';
import { useMagneticButton } from '@/lib/useMagneticButton';

// ─── Pricing config ────────────────────────────────────────────────────────
const PRICING_CONFIG = {
  base: 300,
  pageOptions: {
    single_page:     { label: 'SINGLE_PAGE', delta: 0   },
    three_pages:     { label: '3_PAGES',      delta: 200 },
    four_plus_pages: { label: '4+_PAGES',     delta: 450 },
  },
  addons: {
    auth:            { label: 'AUTH',         delta: 250 },
    admin_dashboard: { label: 'ADMIN_DASH',   delta: 350 },
    ecommerce:       { label: 'E-COMMERCE',   delta: 550 },
  },
  defaultPage: 'three_pages' as 'single_page' | 'three_pages' | 'four_plus_pages',
};

type PageKey  = keyof typeof PRICING_CONFIG.pageOptions;
type AddonKey = keyof typeof PRICING_CONFIG.addons;

// ─── FAQ data ──────────────────────────────────────────────────────────────
const FAQ_ITEMS = [
  {
    q: 'How is the final price confirmed?',
    a: 'The calculator and tier values are estimates. We finalize a scoping document detailing all endpoints, designs, and content pages. Once reviewed, we issue a locked-price Statement of Work (SOW).',
  },
  {
    q: 'Can I upgrade tiers later?',
    a: 'Absolutely. Tiers are modular. You can scale from SIMPLE SEO to PRO, or add chatbot capabilities, at any point post-deployment. Upgrades are configured as discrete delta payloads.',
  },
  {
    q: "What's included in the Admin Dashboard?",
    a: 'The Admin Dashboard addon deploys a secure portal (CMS) integrated with your database. It includes user-role settings, content creation workflows, basic analytics graphs, and schema modifications.',
  },
  {
    q: 'Do you offer payment plans?',
    a: 'For enterprise or complex multi-page website configurations, we offer a 50/50 payment split (50% upfront retainer, 50% on successful build compilation and delivery).',
  },
];

// ─── Matrix $ Rain canvas ──────────────────────────────────────────────────
function MatrixRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let w = (canvas.width = canvas.offsetWidth);
    let h = (canvas.height = canvas.offsetHeight);

    const onResize = () => {
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener('resize', onResize);

    const syms = Array.from({ length: 12 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vy: 0.35 + Math.random() * 0.45,
      opacity: 0.05 + Math.random() * 0.05,
      fontSize: 12 + Math.random() * 12,
    }));

    let raf: number;
    function draw() {
      ctx.clearRect(0, 0, w, h);
      syms.forEach((s) => {
        ctx.fillStyle = `rgba(212,175,55,${s.opacity})`;
        ctx.font = `bold ${s.fontSize}px monospace`;
        ctx.fillText('$', s.x, s.y);
        s.y += s.vy;
        if (s.y > h) { s.y = -20; s.x = Math.random() * w; }
      });
      raf = requestAnimationFrame(draw);
    }
    draw();
    return () => { window.removeEventListener('resize', onResize); cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={canvasRef} className="matrix-rain-canvas" aria-hidden="true" />;
}

// ─── Subnav tab syncing ────────────────────────────────────────────────────
const SUBNAV_TABS = [
  { id: 'seo-block',        label: '[ 01_SEO ]'      },
  { id: 'chatbot-block',    label: '[ 02_CHATBOT ]'   },
  { id: 'website-block',    label: '[ 03_WEBSITE ]'   },
  { id: 'comparison-block', label: '[ 04_MATRIX ]'    },
  { id: 'faq-block',        label: '[ 05_FAQ ]'       },
];

// ─── Main Component ────────────────────────────────────────────────────────
export default function PricingPageClient() {
  // Live clock
  const clockRef = useRef<HTMLSpanElement>(null);
  const magnetic = useMagneticButton();

  // Sub-nav active tab
  const [activeTab, setActiveTab] = useState('seo-block');

  // FAQ open state
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Tier selection: { seo: 'simple'|'pro'|null, chatbot: 'simple'|'pro'|'extra'|null }
  const [selectedTiers, setSelectedTiers] = useState<Record<string, string | null>>({ seo: null, chatbot: null });

  // Configurator state
  const [selectedPage, setSelectedPage] = useState<PageKey>(PRICING_CONFIG.defaultPage);
  const [activeAddons, setActiveAddons] = useState<Set<AddonKey>>(new Set());

  // Readout display values
  const totalRef    = useRef<HTMLSpanElement>(null);
  const statusRef   = useRef<HTMLSpanElement>(null);
  const addonsRef   = useRef<HTMLSpanElement>(null);
  const pagesRef    = useRef<HTMLSpanElement>(null);
  const deltaContainerRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);
  const prevTotalRef  = useRef(0);
  const countupTimer  = useRef<NodeJS.Timeout | null>(null);

  // Mobile menu state (reuse header pattern)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // ── Live clock ──────────────────────────────────────────────
  useEffect(() => {
    const tick = () => {
      if (!clockRef.current) return;
      const now = new Date();
      const utc = now.toUTCString().match(/\d\d:\d\d:\d\d/)?.[0] ?? '--:--:--';
      clockRef.current.textContent = `UTC ${utc} // NODE: DZ_PALM_PRICING // STATUS: ONLINE`;
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // ── Scroll active-tab sync ───────────────────────────────────
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 160;
      let current = '';
      SUBNAV_TABS.forEach(({ id }) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (scrollPos >= el.offsetTop && scrollPos < el.offsetTop + el.offsetHeight) {
          current = id;
        }
      });
      if (current) setActiveTab(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // ── Smooth scroll to section ─────────────────────────────────
  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const offset = 110;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    const lenis = (window as any).lenis;
    if (lenis) { lenis.scrollTo(top, { duration: 1.0 }); }
    else { window.scrollTo({ top, behavior: 'smooth' }); }
    setActiveTab(id);
  }, []);

  // ── Animate count-up ─────────────────────────────────────────
  function animateCountUp(from: number, to: number) {
    if (countupTimer.current) clearInterval(countupTimer.current);
    const steps = 20;
    const step  = (to - from) / steps;
    const delay = 400 / steps;
    let current = from;
    let count   = 0;
    if (totalRef.current) totalRef.current.classList.add('counting');
    setTimeout(() => totalRef.current?.classList.remove('counting'), 450);
    countupTimer.current = setInterval(() => {
      current += step;
      count++;
      if (totalRef.current) totalRef.current.textContent = '$' + Math.round(current).toLocaleString();
      if (count >= steps) {
        clearInterval(countupTimer.current!);
        if (totalRef.current) totalRef.current.textContent = '$' + to.toLocaleString();
        prevTotalRef.current = to;
      }
    }, delay);
  }

  // ── Recalculate when config changes ──────────────────────────
  useEffect(() => {
    const pageCfg   = PRICING_CONFIG.pageOptions[selectedPage];
    const base      = PRICING_CONFIG.base;
    const addonSum  = [...activeAddons].reduce((s, k) => s + (PRICING_CONFIG.addons[k]?.delta ?? 0), 0);
    const grandTotal = base + pageCfg.delta + addonSum;
    const prev = prevTotalRef.current;

    if (statusRef.current) {
      statusRef.current.textContent = 'CALCULATING...';
      setTimeout(() => { if (statusRef.current) statusRef.current.textContent = 'READY'; }, 600);
    }
    if (pagesRef.current)  pagesRef.current.textContent  = pageCfg.label;
    if (addonsRef.current) addonsRef.current.textContent = activeAddons.size === 0 ? '[ NONE ]' : '[ ' + [...activeAddons].map(k => PRICING_CONFIG.addons[k].label).join(', ') + ' ]';

    animateCountUp(prev, grandTotal);

    // Floating delta + pulse icon
    const delta = grandTotal - prev;
    if (!isFirstRender.current && delta !== 0) {
      const floatTag = document.createElement('span');
      floatTag.style.cssText = 'position:absolute;font-family:monospace;font-weight:bold;font-size:14px;white-space:nowrap;';
      floatTag.style.color = delta > 0 ? '#00ff66' : '#ff3333';
      floatTag.textContent = (delta > 0 ? '+$' : '-$') + Math.abs(delta);
      const dc = deltaContainerRef.current;
      if (dc) {
        dc.appendChild(floatTag);
        gsap.fromTo(floatTag,
          { y: 15, opacity: 1, scale: 0.8 },
          { y: -35, opacity: 0, scale: 1.2, duration: 0.8, ease: 'power2.out', onComplete: () => floatTag.remove() }
        );
      }
      const iconEl = document.getElementById('calcTotalIcon');
      if (iconEl) {
        gsap.fromTo(iconEl,
          { scale: 1.5, filter: 'drop-shadow(0 0 10px rgba(212,175,55,0.8))' },
          { scale: 1.0, filter: 'drop-shadow(0 0 0px transparent)', duration: 0.5, ease: 'back.out(2)' }
        );
      }
    }
    isFirstRender.current = false;
  }, [selectedPage, activeAddons]);

  // ── GSAP Scroll entrance animations ─────────────────────────
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const header = document.querySelector('.pricing-header');
    if (header) {
      gsap.fromTo(header, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.0, ease: 'power3.out',
        scrollTrigger: { trigger: header, start: 'top 88%', toggleActions: 'play none none none' } });
    }
    document.querySelectorAll<HTMLElement>('.pricing-standalone-block').forEach(block => {
      gsap.fromTo(block, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out',
        scrollTrigger: { trigger: block, start: 'top 88%', toggleActions: 'play none none none' } });
    });

    return () => ScrollTrigger.getAll().forEach(t => t.kill());
  }, []);

  // ── Estimate summary → contact form ──────────────────────────
  const handleFinalCta = () => {
    const selectedSeoTier = selectedTiers.seo?.toUpperCase() ?? 'NONE';
    const selectedBotTier = selectedTiers.chatbot?.toUpperCase() ?? 'NONE';
    const pageCfg  = PRICING_CONFIG.pageOptions[selectedPage];
    const addonSum = [...activeAddons].reduce((s, k) => s + (PRICING_CONFIG.addons[k]?.delta ?? 0), 0);
    const totalCalc = PRICING_CONFIG.base + pageCfg.delta + addonSum;
    const addonLabels = [...activeAddons].map(k => PRICING_CONFIG.addons[k].label);

    const summary = [
      '[ESTIMATE_REQUEST]',
      '-------------------------',
      `SEO tier: ${selectedSeoTier}`,
      `Chatbot tier: ${selectedBotTier}`,
      '-------------------------',
      `Website Page Count: ${pageCfg.label}`,
      `Website Add-ons: ${addonLabels.length ? addonLabels.join(', ') : 'None'}`,
      `Website Est. Cost: $${totalCalc.toLocaleString()}`,
      '-------------------------',
      'Please confirm pricing matrix and initiate node deployment.',
    ].join('\n');

    sessionStorage.setItem('pending_estimate', summary);
  };

  // ── Toggle addon ──────────────────────────────────────────────
  const toggleAddon = (key: AddonKey) => {
    setActiveAddons(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  // ── Tier card selection ──────────────────────────────────────
  const selectTier = (service: string, tier: string) => {
    setSelectedTiers(prev => ({ ...prev, [service]: tier }));
  };

  // ── Mobile menu body lock ─────────────────────────────────────
  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileMenuOpen]);

  // ─────────────────────────── JSX ─────────────────────────────────────────
  return (
    <div className="theme-sand standalone-pricing-page">
      <div className="film-grain-overlay" />

      {/* SVG FILTERS */}
      <svg style={{ display: 'none' }}>
        <defs>
          <filter id="grain-filter">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={3} stitchTiles="stitch" />
            <feColorMatrix type="matrix" values="1 0 0 0 0, 0 1 0 0 0, 0 0 1 0 0, 0 0 0 0.15 0" />
          </filter>
        </defs>
      </svg>

      <div id="scroll-progress" />

      <CustomCursor />

      {/* ── HEADER ── */}
      <header className="header ghost-header" id="mainNav">
        <div className="nav-logo">
          <Link href="/" className="nav-logo-wrapper magnetic-item liquid-hover" style={{ textDecoration: 'none', color: 'inherit' }} {...magnetic}>
            <span className="nav-monogram">DZ</span>
            <span className="nav-global-tag">GLOBAL VISION</span>
          </Link>
        </div>
        <div className="system-status">SYSTEM STATUS: ACTIVE</div>
        <nav className="nav-links desktop-only" aria-label="Main Navigation">
          {[
            { href: '/#work',    label: 'ARCHIVE'    },
            { href: '/#about',   label: 'LABORATORY' },
            { href: '/#services',label: 'SERVICES'   },
            { href: '/pricing',  label: 'PRICING', active: true },
            { href: '/#contact', label: 'CONNECT'    },
          ].map(({ href, label, active }, i, arr) => (
            <span key={href} style={{ display: 'contents' }}>
              <Link href={href} className={`nav-link liquid-stretch-link magnetic-item${active ? ' nav-link-active' : ''}`} data-text={label} {...magnetic}>
                {label}
              </Link>
              {i < arr.length - 1 && <span className="nav-separator">|</span>}
            </span>
          ))}
        </nav>
        <div className="hud-status-box desktop-only magnetic-item" id="globalStatusBox" {...magnetic}>
          <span ref={clockRef} className="digital-clock">UTC --:--:-- // NODE: DZ_PALM_PRICING // STATUS: ONLINE</span>
          <span className="tech-separator">|</span>
          <span className="pulsating-dot" />
        </div>
        <button
          className="mobile-only mobile-header-btn magnetic-item"
          id="mobileMenuToggle"
          aria-label="Open menu"
          onClick={() => setMobileMenuOpen(true)}
          {...magnetic}
        >
          <span className="pill-text">MENU</span>
        </button>
      </header>

      {/* ── MOBILE FULLSCREEN MENU ── */}
      <nav className={`fullscreen-menu${mobileMenuOpen ? ' menu-open' : ''}`} id="fullscreenMenu" aria-hidden={!mobileMenuOpen}>
        <button className="menu-close-btn" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">✕</button>
        <div className="menu-inner">
          {[
            { href: '/#work',    label: 'ARCHIVE'    },
            { href: '/#about',   label: 'LABORATORY' },
            { href: '/#services',label: 'SERVICES'   },
            { href: '/pricing',  label: 'PRICING', active: true },
            { href: '/#contact', label: 'CONNECT'    },
          ].map(({ href, label, active }) => (
            <Link key={href} href={href} className={`fs-link scramble-text menu-link${active ? ' active' : ''}`} onClick={() => setMobileMenuOpen(false)}>
              {label}
            </Link>
          ))}
        </div>
      </nav>

      <SmoothScrollWrapper>
        <main id="smooth-wrapper">
          <div id="smooth-content">
            <section className="pricing-page-section" id="pricing-matrix">

              <div className="pricing-grain" aria-hidden="true" />
              <div className="pricing-scanlines" aria-hidden="true" />
              <MatrixRain />

              <div className="bg-code-layer code-font tech-element" aria-hidden="true"
                style={{ top: '8%', left: '3%', fontSize: 'clamp(0.5rem, 1vw, 0.8rem)' }}>
                // PRICING_MATRIX: STANDALONE<br />import {'{ configurator }'} from &apos;@dz/pricing&apos;;<br />configurator.mount();
              </div>
              <div className="bg-code-layer code-font tech-element" aria-hidden="true"
                style={{ bottom: '8%', right: '3%', textAlign: 'right', fontSize: 'clamp(0.5rem, 1vw, 0.8rem)' }}>
                // STATUS: COMPILING<br />assert(value === &apos;MAXIMUM&apos;);<br />// dz_palm.v1.0.24
              </div>

              <div className="pricing-container pricing-standalone-container">

                {/* PAGE HEADER */}
                <header className="pricing-header pricing-standalone-header">
                  <div className="pricing-eyebrow-row">
                    <span className="pricing-eyebrow tech-element">// SYSTEM_PRICING_ENGINE_v2.4</span>
                    <span ref={clockRef} className="pricing-eyebrow-right tech-element" id="liveNodeClock">UTC --:--:-- // NODE: DZ_PALM_PRICING // STATUS: ONLINE</span>
                  </div>
                  <h1 className="pricing-headline">
                    <span className="pricing-hl-solid">CONFIGURE_</span>
                    <span className="pricing-hl-outline">SYSTEM</span>
                    <span className="pricing-blink-cur" aria-hidden="true" />
                  </h1>
                  <p className="pricing-subhead">&gt; SELECT MODULE TO CALCULATE COST&nbsp;<span className="pricing-cursor-underscore" aria-hidden="true">_</span></p>
                </header>

                {/* STICKY SUBNAV */}
                <div className="pricing-subnav-wrapper">
                  <nav className="pricing-subnav" aria-label="Pricing Navigation">
                    {SUBNAV_TABS.map(({ id, label }) => (
                      <button
                        key={id}
                        className={`subnav-tab${activeTab === id ? ' tab-active' : ''}`}
                        onClick={() => scrollToSection(id)}
                        aria-current={activeTab === id ? 'true' : undefined}
                      >
                        {label}
                      </button>
                    ))}
                  </nav>
                </div>

                {/* MODULE 01: SEO TIERS */}
                <div className="pricing-service-block pricing-standalone-block" id="seo-block">
                  <div className="pricing-service-label">
                    <span className="psb-index">01</span>
                    <span className="psb-name">// MODULE: SEO_OPTIMIZATION</span>
                    <span className="psb-status svc-status-active">ACTIVE</span>
                  </div>
                  <div className="tier-row">
                    {[
                      { tier: 'simple', filename: 'SEO_SIMPLE.cfg', index: '01', name: 'SIMPLE', price: 250, outcome: 'Top 15 on Google', feats: ['KEYWORD_AUDIT','ON_PAGE_SEO','MONTHLY_REPORT'] },
                      { tier: 'pro',    filename: 'SEO_PRO.cfg',    index: '02', name: 'PRO',    price: 550, outcome: 'Top 5 on Google',  feats: ['FULL_AUDIT','BACKLINK_BUILD','CONTENT_OPT','WEEKLY_REPORT'], recommended: true },
                      { tier: 'extra',  filename: 'SEO_EXTRA.cfg',  index: '03', name: 'EXTRA',  price: 950, outcome: 'Top 3 on Google',  feats: ['FULL_SUITE','AUTHORITY_BUILD','COMPILING...'], locked: true },
                    ].map(({ tier, filename, index, name, price, outcome, feats, recommended, locked }) => (
                      <button
                        key={tier}
                        className={`tier-card${recommended ? ' tier-card--recommended' : ''}${locked ? ' tier-card--locked' : ''}${selectedTiers.seo === tier ? ' tier-selected' : ''}`}
                        data-service="seo"
                        data-tier={tier}
                        aria-label={`SEO ${name} $${price}${recommended ? ' Recommended' : ''}`}
                        disabled={locked}
                        aria-disabled={locked}
                        onClick={() => !locked && selectTier('seo', tier)}
                      >
                        {recommended && <div className="tier-recommended-badge">[RECOMMENDED]</div>}
                        {locked && <div className="tier-locked-badge">[NOT AVAILABLE YET]</div>}
                        <div className={`tier-topbar${locked ? ' tier-topbar--locked' : ''}`}>
                          <span className="ide-dot dot-red" /><span className="ide-dot dot-yellow" /><span className="ide-dot dot-green" style={locked ? { opacity: 0.25 } : undefined} />
                          <span className="tier-filename" style={locked ? { opacity: 0.4 } : undefined}>{filename}</span>
                          <span className="tier-sys-light" style={locked ? { opacity: 0.25 } : undefined}><span className="pulsating-dot" /></span>
                        </div>
                        <div className={`tier-body${locked ? ' tier-body--locked' : ''}`}>
                          {locked && <div className="svc-locked-scanlines" aria-hidden="true" />}
                          <div className="ide-scan-line" /><div className="scan-texture" />
                          <div className={`tier-index${locked ? ' tier-index--locked' : ''}`}>{index}</div>
                          <h3 className={`tier-name${locked ? ' tier-name--locked' : ''}`}>{name}</h3>
                          <div className={`tier-price${locked ? ' tier-price--locked' : ''}`}><span className="tier-currency">$</span>{price}</div>
                          <div className={`tier-output${locked ? ' tier-output--locked' : ''}`}>&gt; OUTPUT: <span className="tier-outcome">{outcome}</span></div>
                          <div className="tier-features">
                            {feats.map(f => <span key={f} className={`tier-feat${locked ? ' tier-feat--locked' : ''}`}>[{f}]</span>)}
                          </div>
                          {!locked && <div className="tier-select-indicator" aria-hidden="true">[ SELECTED ]</div>}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* MODULE 02: CHATBOT TIERS */}
                <div className="pricing-service-block pricing-standalone-block" id="chatbot-block">
                  <div className="pricing-service-label">
                    <span className="psb-index">02</span>
                    <span className="psb-name">// MODULE: CHATBOT_INTEGRATION</span>
                    <span className="psb-status svc-status-active">ACTIVE</span>
                  </div>
                  <div className="tier-row">
                    {[
                      { tier: 'simple', filename: 'BOT_SIMPLE.cfg', index: '01', name: 'SIMPLE', price: 400,  outcome: 'Basic Support Bot',    feats: ['FAQ_AUTOMATION','1_CHANNEL'] },
                      { tier: 'pro',    filename: 'BOT_PRO.cfg',    index: '02', name: 'PRO',    price: 750,  outcome: 'Sales + Support Bot',   feats: ['AI_TRAINED','MULTI_CHANNEL','CRM_SYNC'], recommended: true },
                      { tier: 'extra',  filename: 'BOT_EXTRA.cfg',  index: '03', name: 'EXTRA',  price: 1400, outcome: 'Full AI Agent Suite',   feats: ['CUSTOM_MODEL','VOICE_ENABLED','ANALYTICS_DASH'] },
                    ].map(({ tier, filename, index, name, price, outcome, feats, recommended }) => (
                      <button
                        key={tier}
                        className={`tier-card${recommended ? ' tier-card--recommended' : ''}${selectedTiers.chatbot === tier ? ' tier-selected' : ''}`}
                        data-service="chatbot"
                        data-tier={tier}
                        aria-label={`Chatbot ${name} $${price}${recommended ? ' Recommended' : ''}`}
                        onClick={() => selectTier('chatbot', tier)}
                      >
                        {recommended && <div className="tier-recommended-badge">[RECOMMENDED]</div>}
                        <div className="tier-topbar">
                          <span className="ide-dot dot-red" /><span className="ide-dot dot-yellow" /><span className="ide-dot dot-green" />
                          <span className="tier-filename">{filename}</span>
                          <span className="tier-sys-light"><span className="pulsating-dot" /></span>
                        </div>
                        <div className="tier-body">
                          <div className="ide-scan-line" /><div className="scan-texture" />
                          <div className="tier-index">{index}</div>
                          <h3 className="tier-name">{name}</h3>
                          <div className="tier-price"><span className="tier-currency">$</span>{price}</div>
                          <div className="tier-output">&gt; OUTPUT: <span className="tier-outcome">{outcome}</span></div>
                          <div className="tier-features">
                            {feats.map(f => <span key={f} className="tier-feat">[{f}]</span>)}
                          </div>
                          <div className="tier-select-indicator" aria-hidden="true">[ SELECTED ]</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* MODULE 03: WEBSITE CONFIGURATOR */}
                <div className="pricing-calc-section pricing-standalone-block" id="website-block">
                  <div className="pricing-service-label">
                    <span className="psb-index">03</span>
                    <span className="psb-name">// MODULE: WEBSITE_CONFIGURATOR</span>
                    <span className="psb-status svc-status-active">ACTIVE</span>
                  </div>
                  <div className="calc-layout">
                    {/* LEFT: Feature panels */}
                    <div className="calc-left">
                      <div className="calc-panel-header">
                        <div className="ide-topbar">
                          <span className="ide-dot dot-red" /><span className="ide-dot dot-yellow" /><span className="ide-dot dot-green" />
                          <span className="tier-filename">WEBSITE_CONFIG.cfg</span>
                          <span className="tier-sys-light"><span className="pulsating-dot" /></span>
                        </div>
                      </div>
                      <div className="calc-panel-body">
                        <div className="ide-scan-line" /><div className="scan-texture" />
                        <div className="calc-group-label">// PAGE_COUNT — select one</div>

                        {(Object.entries(PRICING_CONFIG.pageOptions) as [PageKey, { label: string; delta: number }][]).map(([key, { label, delta }]) => (
                          <label
                            key={key}
                            className={`calc-row calc-row--radio${selectedPage === key ? ' calc-row--active' : ''}`}
                            data-feature={key}
                            onClick={() => setSelectedPage(key)}
                          >
                            <span className="calc-check-box" role="radio" aria-checked={selectedPage === key} tabIndex={0} />
                            <span className="calc-feat-name">{label === 'SINGLE_PAGE' ? 'Single Page' : label === '3_PAGES' ? '3 Pages Website' : '4+ Pages Website'}</span>
                            <span className="calc-feat-desc">{label === 'SINGLE_PAGE' ? 'Landing / Portfolio' : label === '3_PAGES' ? 'Home + 2 inner pages' : 'Full multi-page build'}</span>
                            <span className="calc-feat-price" data-base={key === 'single_page' ? 'true' : undefined}>
                              {key === 'single_page' ? 'BASE ($300)' : `+$${delta}`}
                            </span>
                          </label>
                        ))}

                        <div className="calc-divider" />
                        <div className="calc-group-label">// ADD_ONS — toggle any</div>

                        {(Object.entries(PRICING_CONFIG.addons) as [AddonKey, { label: string; delta: number }][]).map(([key, { delta }]) => (
                          <label
                            key={key}
                            className={`calc-row calc-row--checkbox${activeAddons.has(key) ? ' calc-row--active' : ''}`}
                            data-feature={key}
                            onClick={() => toggleAddon(key)}
                          >
                            <span className="calc-check-box" role="checkbox" aria-checked={activeAddons.has(key)} tabIndex={0} />
                            <span className="calc-feat-name">{key === 'auth' ? 'Authentication' : key === 'admin_dashboard' ? 'Admin Dashboard' : 'Orders / E-commerce'}</span>
                            <span className="calc-feat-desc">{key === 'auth' ? 'Login / Signup / JWT' : key === 'admin_dashboard' ? 'Content / User management' : 'Cart, checkout, product catalog'}</span>
                            <span className="calc-feat-price">+${delta}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* RIGHT: Estimate terminal */}
                    <div className="calc-right">
                      <div className="calc-panel-header">
                        <div className="ide-topbar">
                          <span className="ide-dot dot-red" /><span className="ide-dot dot-yellow" /><span className="ide-dot dot-green" />
                          <span className="tier-filename">ESTIMATE_OUTPUT.log</span>
                          <span className="tier-sys-light"><span className="pulsating-dot" /></span>
                        </div>
                      </div>
                      <div className="calc-panel-body calc-readout-body">
                        <div className="ide-scan-line" /><div className="scan-texture" />
                        <div className="calc-readout" id="calcReadout" aria-live="polite">
                          <div className="readout-line readout-dim">&gt; SYSTEM: WEBSITE_CONFIGURATOR_V2</div>
                          <div className="readout-line readout-dim">&gt; NODE: DZ.PALM.PRICING</div>
                          <div className="readout-line readout-sep">───────────────────────────</div>
                          <div className="readout-line">&gt; STATUS: <span ref={statusRef} id="calcStatus" className="readout-gold">READY</span></div>
                          <div className="readout-line readout-sep">───────────────────────────</div>
                          <div className="readout-line">&gt; BASE_PRICE: &nbsp;&nbsp;&nbsp;&nbsp;<span id="calcBase" className="readout-white">$300</span></div>
                          <div className="readout-line">&gt; PAGE_COUNT: &nbsp;&nbsp;&nbsp;&nbsp;<span ref={pagesRef} id="calcPages" className="readout-white">3_PAGES</span></div>
                          <div className="readout-line">&gt; ADD_ONS: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span ref={addonsRef} id="calcAddons" className="readout-white">[ NONE ]</span></div>
                          <div className="readout-line readout-sep">───────────────────────────</div>
                          <div className="readout-line readout-total-row" style={{ position: 'relative' }}>
                            &gt; EST_TOTAL: &nbsp;&nbsp;&nbsp;&nbsp;
                            <span id="calcTotalIcon" style={{ display: 'inline-block', transition: 'all 0.3s ease', color: '#D4AF37', marginRight: 2 }}>$</span>
                            <span ref={totalRef} id="calcTotal" className="readout-total">$0</span>
                            <div ref={deltaContainerRef} id="floatingDeltaContainer" style={{ position: 'absolute', left: 160, top: -15, pointerEvents: 'none', zIndex: 10 }} />
                          </div>
                          <div className="readout-line readout-sep">───────────────────────────</div>
                          <div className="readout-line readout-dim">&gt; // Prices are estimates. Final quote</div>
                          <div className="readout-line readout-dim">&gt; // confirmed after brief on project scope.</div>
                          <span className="readout-cursor">_</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* MODULE 04: COMPARISON MATRIX */}
                <div className="pricing-standalone-block" id="comparison-block">
                  <div className="pricing-service-label">
                    <span className="psb-index">04</span>
                    <span className="psb-name">// MODULE: COMPARISON_TABLE.log</span>
                    <span className="psb-status svc-status-active">ACTIVE</span>
                  </div>
                  <div className="comparison-window">
                    <div className="comparison-topbar">
                      <span className="ide-dot dot-red" /><span className="ide-dot dot-yellow" /><span className="ide-dot dot-green" />
                      <span className="tier-filename">COMPARISON_MATRIX.log</span>
                    </div>
                    <div className="comparison-body">
                      <div className="table-responsive">
                        <table className="matrix-table">
                          <thead>
                            <tr>
                              <th>METRIC</th>
                              <th>SIMPLE</th>
                              <th className="col-recommended">PRO <span className="badge">[RECOMMENDED]</span></th>
                              <th>EXTRA</th>
                            </tr>
                          </thead>
                          <tbody>
                            {[
                              { label: 'PRICE RANGE',   simple: 'SEO: $250\nBOT: $400', pro: 'SEO: $550\nBOT: $750', extra: 'SEO: $950\nBOT: $1400' },
                              { label: 'SEO DELIVERABLE',simple: 'Top 15 ranking focus', pro: 'Top 5 ranking focus', extra: 'Top 3 ranking focus (Compiling)' },
                              { label: 'CHATBOT ENGINE', simple: 'Static FAQ / Single channel', pro: 'AI NLP / Multi-channel', extra: 'Custom LLM / CRM pipelines' },
                              { label: 'TURNAROUND',    simple: '5 - 7 Business Days', pro: '10 - 14 Business Days', extra: '18+ Days' },
                              { label: 'SUPPORT LEVEL', simple: 'Email (48h response)', pro: 'Dedicated Slack + Monthly Audit', extra: '24/7 Priority SLA' },
                            ].map(({ label, simple, pro, extra }) => (
                              <tr key={label}>
                                <td className="row-label">{label}</td>
                                <td>{simple.split('\n').map((l, i) => <span key={i}>{l}{i < simple.split('\n').length - 1 && <br />}</span>)}</td>
                                <td className="col-recommended">{pro.split('\n').map((l, i) => <span key={i}>{l}{i < pro.split('\n').length - 1 && <br />}</span>)}</td>
                                <td>{extra.split('\n').map((l, i) => <span key={i}>{l}{i < extra.split('\n').length - 1 && <br />}</span>)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile cards */}
                      <div className="matrix-cards-mobile">
                        {[
                          { tier: 'SIMPLE TIER', price: 'SEO: $250 / BOT: $400', seo: 'Top 15 focus', chatbot: 'FAQ / Single channel', turnaround: '5 - 7 Days', support: 'Email (48h)' },
                          { tier: 'PRO TIER [RECOMMENDED]', price: 'SEO: $550 / BOT: $750', seo: 'Top 5 focus', chatbot: 'AI NLP / Multi-channel', turnaround: '10 - 14 Days', support: 'Slack + Monthly Audit', recommended: true },
                          { tier: 'EXTRA TIER', price: 'SEO: $950 / BOT: $1400', seo: 'Top 3 focus', chatbot: 'Custom LLM agent', turnaround: '18+ Days', support: '24/7 Priority SLA' },
                        ].map(({ tier, price, seo, chatbot, turnaround, support, recommended }) => (
                          <div key={tier} className={`mobile-matrix-card${recommended ? ' mobile-matrix-card--recommended' : ''}`}>
                            <div className="mmc-header">{tier}</div>
                            <div className="mmc-row"><span>PRICE:</span><span>{price}</span></div>
                            <div className="mmc-row"><span>SEO:</span><span>{seo}</span></div>
                            <div className="mmc-row"><span>CHATBOT:</span><span>{chatbot}</span></div>
                            <div className="mmc-row"><span>TURNAROUND:</span><span>{turnaround}</span></div>
                            <div className="mmc-row"><span>SUPPORT:</span><span>{support}</span></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* MODULE 05: FAQ */}
                <div className="pricing-standalone-block" id="faq-block">
                  <div className="pricing-service-label">
                    <span className="psb-index">05</span>
                    <span className="psb-name">// MODULE: FAQ_LOG.sys</span>
                    <span className="psb-status svc-status-active">ACTIVE</span>
                  </div>
                  <div className="faq-accordion-group">
                    {FAQ_ITEMS.map(({ q, a }, i) => (
                      <div key={i} className={`faq-item${openFaq === i ? ' faq-open' : ''}`}>
                        <button
                          className="faq-trigger"
                          aria-expanded={openFaq === i}
                          onClick={() => setOpenFaq(prev => prev === i ? null : i)}
                        >
                          <span className="faq-icon">&gt;</span>
                          <span className="faq-question">{q}</span>
                        </button>
                        <div
                          className="faq-content"
                          aria-hidden={openFaq !== i}
                          style={{ maxHeight: openFaq === i ? '300px' : undefined }}
                        >
                          <p className="faq-answer">{a}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* TRUST STRIP */}
                <div className="trust-strip-wrapper">
                  <div className="trust-chips">
                    {['12+ PROJECTS SHIPPED','100% CLIENT NDA COMPLIANCE','AVG. 3-WEEK DELIVERY','99.9% RUNTIME SLA'].map(t => (
                      <span key={t} className="svc-tag">[ {t} ]</span>
                    ))}
                  </div>
                </div>

                {/* FINAL CTA */}
                <div className="pricing-final-cta">
                  <h3 className="final-cta-headline">&gt; READY TO DEPLOY?</h3>
                  <p className="final-cta-sub">EXECUTE CURRENT BILLING CONFIGURATION ON TARGET NODE</p>
                  <Link
                    href="/#contact"
                    className="calc-cta final-execute-cta magnetic-item haptic-btn"
                    id="finalPricingCta"
                    aria-label="Execute estimate and contact"
                    onClick={handleFinalCta}
                    {...magnetic}
                  >
                    <span className="svc-cta-fill" />
                    <span className="calc-cta-label"><span className="code-symbol">{'{'}</span> EXECUTE_ESTIMATE → CONTACT <span className="code-symbol">{'}'}</span></span>
                    <span className="svc-cta-arrow">↗</span>
                  </Link>
                </div>

                <div className="section-end-comment tech-element" style={{ marginTop: 'var(--space-3xl)' }}>
                  // [ END STANDALONE MODULE: PRICING ] — dz_palm.billing
                </div>

              </div>
            </section>

            {/* FOOTER */}
            <footer className="footer-bottom-bar" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '40px var(--space-xl) 60px' }}>
              <div className="pricing-container" style={{ maxWidth: 1400, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
                <span className="copyright">/* © 2026 DZ PALM — ALGERIAN ROOTS // GLOBAL VISION */</span>
                <span className="code-symbol tech-element" style={{ fontSize: 10, opacity: 0.3 }}>// SYSTEM_BOOT: OK // PROD_NODE_99</span>
              </div>
            </footer>
          </div>
        </main>
      </SmoothScrollWrapper>
    </div>
  );
}
