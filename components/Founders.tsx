'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TextScramble } from '@/lib/textScramble';
import { useMagneticButton } from '@/lib/useMagneticButton';

const terminalMessages = [
  "[INIT_SUCCESS] Neural bridge established.",
  "[SYNCING_VISION...] Downloading architecture.",
  "[WARNING] High aesthetic load detected.",
  "> Analyzing brutalist geometries...",
  "> Recompiling global strategy...",
  "[NODE_01] Latency: 0.02ms. Optimal.",
  "[NODE_02] Expansion rate: 100%."
];

export default function Founders() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const term1Ref = useRef<HTMLDivElement>(null);
  const term2Ref = useRef<HTMLDivElement>(null);
  const magnetic = useMagneticButton();

  // Terminals logic
  useEffect(() => {
    let termInterval1: NodeJS.Timeout;
    let termInterval2: NodeJS.Timeout;
    const termSpeed1 = 3000;
    const termSpeed2 = 4000;

    const pushMessage = (termEl: HTMLDivElement | null) => {
      if (!termEl) return;
      const line = document.createElement('div');
      line.className = 'terminal-line';
      line.innerText = terminalMessages[Math.floor(Math.random() * terminalMessages.length)];
      termEl.appendChild(line);
      if (termEl.children.length > 3) {
        termEl.removeChild(termEl.firstChild!);
      }
    };

    const startTerminals = (multiplier = 1) => {
      clearInterval(termInterval1);
      clearInterval(termInterval2);
      termInterval1 = setInterval(() => pushMessage(term1Ref.current), termSpeed1 * multiplier);
      termInterval2 = setInterval(() => pushMessage(term2Ref.current), termSpeed2 * multiplier);
    };

    startTerminals();

    // Speed up on card hover
    const ideCards = document.querySelectorAll('.ide-card');
    const enterHandlers: (() => void)[] = [];
    const leaveHandlers: (() => void)[] = [];

    ideCards.forEach((card, idx) => {
      const enter = () => startTerminals(0.2);
      const leave = () => startTerminals(1);
      card.addEventListener('mouseenter', enter);
      card.addEventListener('mouseleave', leave);
      enterHandlers.push(enter);
      leaveHandlers.push(leave);
    });

    // Random Glitch Trigger on cards
    const glitchInterval = setInterval(() => {
      ideCards.forEach(card => {
        if (Math.random() > 0.7) {
          card.classList.add('glitch-active');
          setTimeout(() => card.classList.remove('glitch-active'), 200);
        }
      });
    }, 3000);

    return () => {
      clearInterval(termInterval1);
      clearInterval(termInterval2);
      clearInterval(glitchInterval);
      ideCards.forEach((card, idx) => {
        card.removeEventListener('mouseenter', enterHandlers[idx]);
        card.removeEventListener('mouseleave', leaveHandlers[idx]);
      });
    };
  }, []);

  // CPU Waveform & Entrance ScrollTrigger
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    // CPU Waveform
    const barsTweens: gsap.core.Tween[] = [];
    document.querySelectorAll('.cpu-waveform').forEach(waveform => {
      const bars = waveform.querySelectorAll('.cpu-bar');
      bars.forEach(bar => {
        const tween = gsap.to(bar, {
          height: () => 20 + Math.random() * 80 + '%',
          duration: 0.2 + Math.random() * 0.3,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut'
        });
        barsTweens.push(tween);
      });
    });

    // Duumvirate Section entrance animations
    const trigger = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: "top 75%",
      onEnter: () => {
        sectionRef.current?.classList.add('glitch-active');
        setTimeout(() => sectionRef.current?.classList.remove('glitch-active'), 1000);

        // Scramble Title
        document.querySelectorAll('.founder-scramble').forEach(el => {
          const raw = el as HTMLElement;
          const finalString = raw.getAttribute('data-scramble') || raw.innerText;
          const scram = new TextScramble(raw);
          scram.setText(finalString);
        });

        // Slide profiles in
        const tl = gsap.timeline();
        tl.fromTo('.gs-profile-slide-left',
          { x: -150, opacity: 0 },
          { x: 0, opacity: 1, duration: 1.5, ease: 'power3.out' }
        )
          .fromTo('.gs-profile-slide-right',
            { x: 150, opacity: 0 },
            { x: 0, opacity: 1, duration: 1.5, ease: 'power3.out' },
            "-=1.2"
          )
          .fromTo('.gs-profile-slide-left .founder-img',
            { scale: 1.1 },
            { scale: 1, duration: 4, ease: 'power2.out' },
            "-=1.5"
          )
          .fromTo('.gs-profile-slide-right .founder-img',
            { scale: 1.1 },
            { scale: 1, duration: 4, ease: 'power2.out' },
            "-=4"
          )
          .fromTo('.tag-left .meta-tag',
            { y: -20, opacity: 0 },
            { y: 0, opacity: 0.3, duration: 0.8, stagger: 0.2, ease: 'power2.out' },
            "-=3.5"
          )
          .fromTo('.tag-right .meta-tag',
            { y: -20, opacity: 0 },
            { y: 0, opacity: 0.3, duration: 0.8, stagger: 0.2, ease: 'power2.out' },
            "-=3.5"
          );
      },
      once: true
    });

    return () => {
      barsTweens.forEach(t => t.kill());
      trigger.kill();
    };
  }, []);

  // Flashlight mask reveal logic
  useEffect(() => {
    const RADIUS = 120; // Size of color reveal circle
    const LERP = 0.12;

    const wraps = document.querySelectorAll('.founder-img-wrap');
    const cleanups: (() => void)[] = [];

    wraps.forEach(w => {
      const wrap = w as HTMLElement;
      const colorImg = wrap.querySelector('.color-img') as HTMLImageElement;
      const baseImg = wrap.querySelector('.base-img') as HTMLImageElement;
      const profile = wrap.closest('.founder-profile') as HTMLElement;
      if (!colorImg || !baseImg || !profile) return;

      let rafId = 0;
      let mouseX = 0;
      let mouseY = 0;
      let currentX = 0;
      let currentY = 0;
      let isHovered = false;

      const updateClipPath = () => {
        if (!isHovered) return;
        currentX += (mouseX - currentX) * LERP;
        currentY += (mouseY - currentY) * LERP;
        colorImg.style.clipPath = `circle(${RADIUS}px at ${currentX}px ${currentY}px)`;
        rafId = requestAnimationFrame(updateClipPath);
      };

      const handleMouseEnter = () => {
        isHovered = true;
        wrap.classList.add('portrait-is-hovered');
        profile.classList.add('portrait-active');

        gsap.to(baseImg, { scale: 1.05, duration: 0.8, ease: 'power2.out' });
        gsap.to(colorImg, { scale: 1.05, duration: 0.8, ease: 'power2.out' });

        currentX = mouseX;
        currentY = mouseY;
        colorImg.style.clipPath = `circle(0px at ${mouseX}px ${mouseY}px)`;

        const fillProgress = { r: 0 };
        gsap.to(fillProgress, {
          r: RADIUS,
          duration: 0.4,
          ease: 'power3.out',
          onUpdate() {
            colorImg.style.clipPath = `circle(${fillProgress.r}px at ${currentX}px ${currentY}px)`;
          }
        });

        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(updateClipPath);
      };

      const handleMouseMove = (e: MouseEvent) => {
        const rect = wrap.getBoundingClientRect();
        mouseX = e.clientX - rect.left;
        mouseY = e.clientY - rect.top;
      };

      const handleMouseLeave = () => {
        isHovered = false;
        cancelAnimationFrame(rafId);
        wrap.classList.remove('portrait-is-hovered');
        profile.classList.remove('portrait-active');

        const collapseObj = { r: RADIUS };
        gsap.to(collapseObj, {
          r: 0,
          duration: 0.5,
          ease: 'power3.in',
          onUpdate() {
            colorImg.style.clipPath = `circle(${collapseObj.r}px at ${currentX}px ${currentY}px)`;
          },
          onComplete: () => {
            colorImg.style.clipPath = 'circle(0px at 50% 50%)';
          }
        });

        gsap.to([baseImg, colorImg], { scale: 1, duration: 0.6, ease: 'power2.inOut' });
      };

      wrap.addEventListener('mouseenter', handleMouseEnter);
      wrap.addEventListener('mousemove', handleMouseMove);
      wrap.addEventListener('mouseleave', handleMouseLeave);

      cleanups.push(() => {
        wrap.removeEventListener('mouseenter', handleMouseEnter);
        wrap.removeEventListener('mousemove', handleMouseMove);
        wrap.removeEventListener('mouseleave', handleMouseLeave);
        cancelAnimationFrame(rafId);
      });
    });

    return () => {
      cleanups.forEach(c => c());
    };
  }, []);

  return (
    <section ref={sectionRef} className="founders-section section-padding" id="founders" aria-label="Founders">
      <div className="hud-coords hud-top-right tech-element editorial-serif">SYS.LOAD: OK</div>

      <div className="bg-code-layer code-font tech-element" aria-hidden="true" style={{ top: '15%', right: '5%', textAlign: 'right' }}>
        class Founder {'{'}<br />&nbsp;&nbsp;constructor(role)
        {'{'}<br />&nbsp;&nbsp;&nbsp;&nbsp;this.role = role;<br />&nbsp;&nbsp;&nbsp;&nbsp;this.vision =
        Infinity;<br />&nbsp;&nbsp;{'}'}<br />{'}'}
      </div>

      <div className="kinetic-blob blob-1"></div>
      <div className="kinetic-blob blob-2"></div>
      <div className="kinetic-blob blob-3"></div>

      <div className="founders-grid">
        {/* Founder 01 */}
        <div className="founder-profile profile-left gs-profile-slide-left">
          <h2 className="founder-name magnetic-item founder-scramble parallax-layer" data-parallax="-0.05" data-scramble="OWNER 01" {...magnetic}>
            OWNER 01
          </h2>
          <div className="portrait-meta-tags tag-left">
            <span className="meta-tag"><span className="editorial-serif">FNDR_ID:</span> <span className="tag-data">001 <span className="data-stream">101101001</span></span></span>
            <span className="meta-tag"><span className="editorial-serif">STATUS:</span> <span className="tag-data">ACTIVE <span className="data-stream">36.7538° N</span></span></span>
            <span className="meta-tag"><span className="editorial-serif">ORIGIN:</span> <span className="tag-data">NORTH_AFRICA <span className="data-stream">SYSTEM_OK</span></span></span>
          </div>
          <div className="founder-img-wrap parallax-layer" data-parallax="0.02">
            <div className="grain-overlay"></div>
            <div className="hud-bracket top-left"></div>
            <div className="hud-bracket top-right"></div>
            <div className="hud-bracket bottom-left"></div>
            <div className="hud-bracket bottom-right"></div>
            <div className="blueprint-coord bp-top-left">[X:45.3 Y:12.1]</div>
            <div className="blueprint-coord bp-bottom-right">[SYS:ONLINE]</div>
            <div className="portrait-scan-line"></div>
            <img src="/portrait-01.jpg" alt="Owner 01" className="founder-img grayscale-filter base-img" style={{ filter: 'grayscale(100%) contrast(140%)' }} />
            <img src="/portrait-01.jpg" alt="Owner 01 Color" className="founder-img color-img" style={{ clipPath: 'circle(0px at 50% 50%)' }} />
          </div>

          <div className="ide-card founder-code-snippet parallax-layer" data-parallax="0.12" id="snippet01">
            <div className="ide-topbar">
              <span className="ide-dot dot-red"></span>
              <span className="ide-dot dot-yellow"></span>
              <span className="ide-dot dot-green"></span>
              <span className="ide-filename">CORE_ENGINE.sys</span>
              <span className="ide-system-light"><span className="pulsating-dot"></span></span>
            </div>
            <div className="ide-body">
              <div className="ide-scan-line"></div>
              <div className="scan-texture"></div>
              <div className="ide-code-lines">
                <div className="ide-line"><span className="ln">01</span><span className="kw">const</span> <span className="var">ARCHITECT_01</span> <span className="sym">=</span> {'{'}</div>
                <div className="ide-line"><span className="ln">02</span>&nbsp;&nbsp;<span className="prop">role</span><span className="sym">:</span> <span className="str">&apos;Visionary&apos;</span><span className="sym">,</span></div>
                <div className="ide-line"><span className="ln">03</span>&nbsp;&nbsp;<span className="prop">status</span><span className="sym">:</span> <span className="str">&apos;Active&apos;</span><span className="sym">,</span></div>
                <div className="ide-line"><span className="ln">04</span>&nbsp;&nbsp;<span className="prop">origin</span><span className="sym">:</span> <span className="str">&apos;DZ&apos;</span><span className="sym">,</span></div>
                <div className="ide-line"><span className="ln">05</span>&nbsp;&nbsp;<span className="prop">node</span><span className="sym">:</span> <span className="str">&apos;PROD_01&apos;</span></div>
                <div className="ide-line"><span className="ln">06</span><span className="sym">{'}'};</span><span className="typing-cursor"></span></div>
              </div>
              <div className="cpu-waveform">
                <div className="cpu-bar"></div>
                <div className="cpu-bar"></div>
                <div className="cpu-bar"></div>
                <div className="cpu-bar"></div>
                <div className="cpu-bar"></div>
              </div>
              <div ref={term1Ref} className="live-terminal" id="terminal-01"></div>
            </div>
          </div>
          <p className="founder-role scramble-text">LEAD VISIONARY</p>
        </div>

        {/* Manifesto */}
        <div className="founders-manifesto gs-reveal">
          <div className="manifesto-symbol tech-element">{'{ =>'}</div>
          <p className="manifesto-quote">
            &quot;Bridging the ancestral dunes of the Sahara with the brutalist concrete of tomorrow. This is our culture. This is DZ PALM.&quot;
          </p>
          <div className="manifesto-symbol tech-element">{'</> }'}</div>
        </div>

        {/* Founder 02 */}
        <div className="founder-profile profile-right gs-profile-slide-right">
          <h2 className="founder-name magnetic-item founder-scramble parallax-layer" data-parallax="-0.05" data-scramble="OWNER 02" {...magnetic}>
            OWNER 02
          </h2>
          <div className="portrait-meta-tags tag-right">
            <span className="meta-tag"><span className="editorial-serif">FNDR_ID:</span> <span className="tag-data">002 <span className="data-stream">010010110</span></span></span>
            <span className="meta-tag"><span className="editorial-serif">VISION:</span> <span className="tag-data">GLOBAL <span className="data-stream">SYNC_ACTIVE</span></span></span>
            <span className="meta-tag"><span className="editorial-serif">STATUS:</span> <span className="tag-data">ONLINE <span className="data-stream">NODE_02</span></span></span>
          </div>
          <div className="founder-img-wrap parallax-layer" data-parallax="0.02">
            <div className="grain-overlay"></div>
            <div className="hud-bracket top-left"></div>
            <div className="hud-bracket top-right"></div>
            <div className="hud-bracket bottom-left"></div>
            <div className="hud-bracket bottom-right"></div>
            <div className="blueprint-coord bp-top-left">[X:90.1 Y:22.4]</div>
            <div className="blueprint-coord bp-bottom-right">[SYS:LINKED]</div>
            <div className="portrait-scan-line"></div>
            <img src="/portrait-02.jpg" alt="Owner 02" className="founder-img grayscale-filter base-img" style={{ filter: 'grayscale(100%) contrast(140%)' }} />
            <img src="/portrait-02.jpg" alt="Owner 02 Color" className="founder-img color-img" style={{ clipPath: 'circle(0px at 50% 50%)' }} />
          </div>

          <div className="ide-card founder-code-snippet parallax-layer" data-parallax="-0.15" id="snippet02">
            <div className="ide-topbar">
              <span className="ide-dot dot-red"></span>
              <span className="ide-dot dot-yellow"></span>
              <span className="ide-dot dot-green"></span>
              <span className="ide-filename">GLOBAL_VISION.sys</span>
              <span className="ide-system-light"><span className="pulsating-dot"></span></span>
            </div>
            <div className="ide-body">
              <div className="ide-scan-line"></div>
              <div className="scan-texture"></div>
              <div className="ide-code-lines">
                <div className="ide-line"><span className="ln">01</span><span className="kw">export</span> <span className="kw">const</span> <span className="var">DIRECTOR_02</span> <span className="sym">=</span> {'{'}</div>
                <div className="ide-line"><span className="ln">02</span>&nbsp;&nbsp;<span className="prop">focus</span><span className="sym">:</span> <span className="str">&apos;Global Strategy&apos;</span><span className="sym">,</span></div>
                <div className="ide-line"><span className="ln">03</span>&nbsp;&nbsp;<span className="prop">reach</span><span className="sym">:</span> <span className="str">&apos;Worldwide&apos;</span><span className="sym">,</span></div>
                <div className="ide-line"><span className="ln">04</span>&nbsp;&nbsp;<span className="prop">node</span><span className="sym">:</span> <span className="str">&apos;DZ_02&apos;</span><span className="sym">,</span></div>
                <div className="ide-line"><span className="ln">05</span>&nbsp;&nbsp;<span className="comment">// init system boot sequence</span></div>
                <div className="ide-line"><span className="ln">06</span><span className="sym">{'}'};</span><span className="typing-cursor"></span></div>
              </div>
              <div className="cpu-waveform">
                <div className="cpu-bar"></div>
                <div className="cpu-bar"></div>
                <div className="cpu-bar"></div>
                <div className="cpu-bar"></div>
                <div className="cpu-bar"></div>
              </div>
              <div ref={term2Ref} className="live-terminal" id="terminal-02"></div>
            </div>
          </div>
          <p className="founder-role scramble-text">CREATIVE DIRECTOR</p>
        </div>
      </div>

      <div className="section-vertical-text left-vertical tech-element">BUILD_ID: PROD_2026.04</div>
      <div className="section-vertical-text right-vertical tech-element">LATENCY: 0.02ms</div>
      <div className="section-end-comment tech-element">// [ END SECTION: DUUMVIRATE ] — dz_palm.core v1.0.24</div>
    </section>
  );
}
