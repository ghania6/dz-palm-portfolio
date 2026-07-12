'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useMagneticButton } from '@/lib/useMagneticButton';

const tzData = [
  { tz: 'America/New_York', label: 'NYC', coords: '40.7128° N, 74.0060° W' },
  { tz: 'Europe/London', label: 'LDN', coords: '51.5074° N, 0.1278° W' },
  { tz: 'Asia/Tokyo', label: 'TYO', coords: '35.6762° N, 139.6503° E' },
  { tz: 'UTC', label: 'UTC', coords: '36.7538° N, 3.0588° E' }
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tzIndex, setTzIndex] = useState(3); // UTC by default
  const [timeStr, setTimeStr] = useState('');
  const clockIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const scrambleIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const fullscreenMenuRef = useRef<HTMLDivElement>(null);
  const magnetic = useMagneticButton();

  // Time Formatter
  const formatTime = (tz: string) => {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).format(new Date());
  };

  // Clock Update
  const updateClock = (index: number) => {
    const current = tzData[index];
    const formatted = formatTime(current.tz);
    setTimeStr(`${current.label} ${formatted} // ${current.coords}`);
  };

  useEffect(() => {
    updateClock(tzIndex);
    clockIntervalRef.current = setInterval(() => {
      updateClock(tzIndex);
    }, 1000);

    return () => {
      if (clockIntervalRef.current) clearInterval(clockIntervalRef.current);
      if (scrambleIntervalRef.current) clearInterval(scrambleIntervalRef.current);
    };
  }, [tzIndex]);

  // HUD Status Box mouse interactions
  const handleHUDMouseEnter = () => {
    if (clockIntervalRef.current) clearInterval(clockIntervalRef.current);
    scrambleIntervalRef.current = setInterval(() => {
      const randIdx = Math.floor(Math.random() * (tzData.length - 1));
      updateClock(randIdx);
    }, 100);
  };

  const handleHUDMouseLeave = () => {
    if (scrambleIntervalRef.current) clearInterval(scrambleIntervalRef.current);
    setTzIndex(3);
    updateClock(3);
    clockIntervalRef.current = setInterval(() => {
      updateClock(3);
    }, 1000);
  };

  // Toggle mobile fullscreen menu
  const handleToggleMenu = () => {
    const targetState = !menuOpen;
    setMenuOpen(targetState);

    const tl = gsap.timeline();
    if (targetState) {
      gsap.set(fullscreenMenuRef.current, { visibility: 'visible' });
      tl.to(fullscreenMenuRef.current, { clipPath: 'circle(150% at 50% 100%)', duration: 0.8, ease: 'power3.inOut' })
        .fromTo('.fs-link',
          { y: 50, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.1, duration: 0.5, ease: 'back.out(1.5)' },
          "-=0.4"
        );
    } else {
      tl.to('.fs-link', { y: 20, opacity: 0, duration: 0.3 })
        .to(fullscreenMenuRef.current, {
          clipPath: 'circle(0% at 50% 100%)',
          duration: 0.6,
          ease: 'power3.inOut',
          onComplete: () => {
            gsap.set(fullscreenMenuRef.current, { visibility: 'hidden' });
          }
        });
    }
  };

  // Link Hover Liquid Stretch & Text Scramble
  const hudData = ["36.75° N, 3.05° E", "DZ-16000", "SYS_NODE:01", "ALGIERS_HUD", "31.95° N, 5.15° E"];
  const stretchIntervals = useRef<{ [key: string]: NodeJS.Timeout }>({});

  const handleLinkMouseEnter = (e: React.MouseEvent<HTMLAnchorElement>, originalText: string) => {
    const el = e.currentTarget;
    gsap.to(el, { skewX: -15, scaleX: 1.1, duration: 0.3, ease: "power2.out" });

    let iterations = 0;
    const key = originalText;
    if (stretchIntervals.current[key]) clearInterval(stretchIntervals.current[key]);

    stretchIntervals.current[key] = setInterval(() => {
      el.innerText = hudData[Math.floor(Math.random() * hudData.length)];
      iterations++;
      if (iterations > 8) {
        clearInterval(stretchIntervals.current[key]);
        el.innerText = hudData[Math.floor(Math.random() * hudData.length)];
      }
    }, 40);
  };

  const handleLinkMouseLeave = (e: React.MouseEvent<HTMLAnchorElement>, originalText: string) => {
    const el = e.currentTarget;
    const key = originalText;
    if (stretchIntervals.current[key]) clearInterval(stretchIntervals.current[key]);

    gsap.to(el, { skewX: 0, scaleX: 1, duration: 0.5, ease: "elastic.out(1, 0.3)" });
    el.innerText = originalText;
  };

  return (
    <>
      <header className="header ghost-header" id="mainNav">
        <div className="nav-logo">
          <div className="nav-logo-wrapper magnetic-item liquid-hover" {...magnetic}>
            <span className="nav-monogram">DZ</span>
            <span className="nav-global-tag">GLOBAL VISION</span>
          </div>
          <div className="system-status">SYSTEM STATUS: ACTIVE</div>
        </div>

        <nav className="nav-links desktop-only" aria-label="Main Navigation">
          <a
            href="#work"
            className="nav-link liquid-stretch-link magnetic-item"
            data-text="ARCHIVE"
            onMouseEnter={(e) => handleLinkMouseEnter(e, 'ARCHIVE')}
            onMouseMove={magnetic.onMouseMove}
            onMouseLeave={(e) => { handleLinkMouseLeave(e, 'ARCHIVE'); magnetic.onMouseLeave(e); }}
          >
            ARCHIVE
          </a>
          <span className="nav-separator">|</span>
          <a
            href="#founders"
            className="nav-link liquid-stretch-link magnetic-item"
            data-text="LABORATORY"
            onMouseEnter={(e) => handleLinkMouseEnter(e, 'LABORATORY')}
            onMouseMove={magnetic.onMouseMove}
            onMouseLeave={(e) => { handleLinkMouseLeave(e, 'LABORATORY'); magnetic.onMouseLeave(e); }}
          >
            LABORATORY
          </a>
          <span className="nav-separator">|</span>
          <a
            href="#services"
            className="nav-link liquid-stretch-link magnetic-item"
            data-text="SERVICES"
            onMouseEnter={(e) => handleLinkMouseEnter(e, 'SERVICES')}
            onMouseMove={magnetic.onMouseMove}
            onMouseLeave={(e) => { handleLinkMouseLeave(e, 'SERVICES'); magnetic.onMouseLeave(e); }}
          >
            SERVICES
          </a>
          <span className="nav-separator">|</span>
          <a
            href="/pricing"
            className="nav-link liquid-stretch-link magnetic-item"
            data-text="PRICING"
            onMouseEnter={(e) => handleLinkMouseEnter(e, 'PRICING')}
            onMouseMove={magnetic.onMouseMove}
            onMouseLeave={(e) => { handleLinkMouseLeave(e, 'PRICING'); magnetic.onMouseLeave(e); }}
          >
            PRICING
          </a>
          <span className="nav-separator">|</span>
          <a
            href="#contact"
            className="nav-link liquid-stretch-link magnetic-item"
            data-text="CONNECT"
            onMouseEnter={(e) => handleLinkMouseEnter(e, 'CONNECT')}
            onMouseMove={magnetic.onMouseMove}
            onMouseLeave={(e) => { handleLinkMouseLeave(e, 'CONNECT'); magnetic.onMouseLeave(e); }}
          >
            CONNECT
          </a>
        </nav>

        <div
          className="hud-status-box desktop-only magnetic-item"
          id="globalStatusBox"
          onMouseEnter={handleHUDMouseEnter}
          onMouseMove={magnetic.onMouseMove}
          onMouseLeave={(e) => { handleHUDMouseLeave(); magnetic.onMouseLeave(e); }}
        >
          <span className="digital-clock" id="globalClock">
            {timeStr}
          </span>
          <span className="tech-separator">|</span>
          <span className="fps-counter" id="fpsCounter">
            FPS: 60
          </span>
          <span className="pulsating-dot"></span>
        </div>

        <div
          className="mobile-only mobile-header-btn magnetic-item"
          id="mobileMenuToggle"
          onClick={handleToggleMenu}
          {...magnetic}
        >
          <span className="pill-text">{menuOpen ? '[ X CLOSE ]' : '[ ≡ MENU ]'}</span>
        </div>
      </header>

      {/* FULLSCREEN MOBILE MENU OVERLAY */}
      <nav ref={fullscreenMenuRef} className="fullscreen-menu" id="fullscreenMenu">
        <div className="fs-close-btn" id="fsCloseBtn" onClick={handleToggleMenu}>
          [ X CLOSE ]
        </div>
        <div className="menu-inner">
          <a href="#work" className="fs-link scramble-text menu-link" onClick={handleToggleMenu}>
            ARCHIVE
          </a>
          <a href="#founders" className="fs-link scramble-text menu-link" onClick={handleToggleMenu}>
            LABORATORY
          </a>
          <a href="#services" className="fs-link scramble-text menu-link" onClick={handleToggleMenu}>
            SERVICES
          </a>
          <a href="/pricing" className="fs-link scramble-text menu-link" onClick={handleToggleMenu}>
            PRICING
          </a>
          <a href="#contact" className="fs-link scramble-text menu-link" onClick={handleToggleMenu}>
            CONNECT
          </a>
        </div>
      </nav>
    </>
  );
}
