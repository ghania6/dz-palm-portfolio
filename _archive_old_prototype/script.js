// --- 0. DEVICE DETECTION ---
const isTouch = window.matchMedia("(pointer: coarse)").matches;

// --- 1. GLOBAL STATE & LENIS INITIALIZATION ---
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  direction: 'vertical',
  gestureDirection: 'vertical',
  smooth: true,
  touchMultiplier: 2 // Premium mobile flick
});

lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => { lenis.raf(time * 1000) });
gsap.ticker.lagSmoothing(0);

// --- 1.5 GLOBAL DIGITAL CLOCK & HUD SCRAMBLE ---
const globalClockEl = document.getElementById('globalClock');
const statusBox = document.getElementById('globalStatusBox');
const defaultCoords = "36.7538° N, 3.0588° E";

const tzData = [
  { tz: 'America/New_York', label: 'NYC', coords: '40.7128° N, 74.0060° W' },
  { tz: 'Europe/London', label: 'LDN', coords: '51.5074° N, 0.1278° W' },
  { tz: 'Asia/Tokyo', label: 'TYO', coords: '35.6762° N, 139.6503° E' },
  { tz: 'UTC', label: 'UTC', coords: defaultCoords }
];

let activeTzIndex = 3; // Default is UTC
let clockInterval;
let hudScrambleInterval;

function formatTime(tz) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false
  }).format(new Date());
}

function updateGlobalClock() {
  if (!globalClockEl) return;
  const currentData = tzData[activeTzIndex];
  const timeString = formatTime(currentData.tz);
  globalClockEl.innerText = `${currentData.label} ${timeString} // ${currentData.coords}`;
}

clockInterval = setInterval(updateGlobalClock, 1000);
updateGlobalClock();

if (statusBox) {
  statusBox.addEventListener('mouseenter', () => {
    hudScrambleInterval = setInterval(() => {
      activeTzIndex = Math.floor(Math.random() * (tzData.length - 1)); // 0, 1, or 2 (NYC, LDN, TYO)
      updateGlobalClock();
    }, 100);
  });

  statusBox.addEventListener('mouseleave', () => {
    clearInterval(hudScrambleInterval);
    activeTzIndex = 3; // Back to UTC
    updateGlobalClock();
  });
}


// --- 2. LERP MATH & CUSTOM CURSOR (DESKTOP ONLY) ---
const cursorDot = document.getElementById('cursorDot');
const cursorGlow = document.getElementById('cursorGlow');

let mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
let cursorOuter = { x: mouse.x, y: mouse.y };
let cursorInner = { x: mouse.x, y: mouse.y };
let gyro = { x: 0, y: 0 }; // For mobile parallax
let trail1Pos = { x: mouse.x, y: mouse.y };
let trail2Pos = { x: mouse.x, y: mouse.y };
let trail3Pos = { x: mouse.x, y: mouse.y };

const lerp = (start, end, amt) => (1 - amt) * start + amt * end;

if (!isTouch) {
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  // Hover states for links, buttons, project cards
  const interactiveElements = document.querySelectorAll('a, button, .proj-card, .magnetic-item');
  interactiveElements.forEach(el => {
    el.addEventListener('mouseenter', () => {
      if (cursorDot && !el.classList.contains('editorial-card')) cursorDot.classList.add('hover-active');
      if (cursorGlow) cursorGlow.classList.add('hover-active');
    });
    el.addEventListener('mouseleave', () => {
      if (cursorDot) cursorDot.classList.remove('hover-active');
      if (cursorGlow) cursorGlow.classList.remove('hover-active');
    });
  });

  // Editorial Card Special Cursor
  document.querySelectorAll('.editorial-card').forEach(card => {
    card.addEventListener('mouseenter', () => {
      if (cursorDot) {
        cursorDot.classList.remove('hover-active');
        cursorDot.classList.add('view-project-mode');
        // Inject SVG text
        if (!cursorDot.querySelector('svg')) {
          cursorDot.innerHTML = `
            <svg viewBox="0 0 100 100">
              <path id="circlePath" d="M 50, 50 m -35, 0 a 35,35 0 1,1 70,0 a 35,35 0 1,1 -70,0" fill="none" />
              <text>
                <textPath href="#circlePath" startOffset="0%">VIEW_PROJECT - VIEW_PROJECT - </textPath>
              </text>
            </svg>
          `;
        }
      }
      if (cursorGlow) cursorGlow.classList.add('hover-active'); // hide outer glow
    });
    card.addEventListener('mouseleave', () => {
      if (cursorDot) {
        cursorDot.classList.remove('view-project-mode');
        cursorDot.innerHTML = ''; // Remove SVG
      }
      if (cursorGlow) cursorGlow.classList.remove('hover-active');
    });
  });

  // Click state
  window.addEventListener('mousedown', () => {
    if (cursorDot) {
      cursorDot.classList.add('click-pulse');
      setTimeout(() => cursorDot.classList.remove('click-pulse'), 200);
    }
  });

  // Magnetic hover logic
  const magneticItems = document.querySelectorAll('.magnetic-item');
  magneticItems.forEach(item => {
    item.addEventListener('mousemove', (e) => {
      const rect = item.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      gsap.to(item, { x: x * 0.4, y: y * 0.4, duration: 0.4, ease: 'power2.out' });
    });
    item.addEventListener('mouseleave', () => {
      gsap.to(item, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.3)' });
    });
  });
}

// --- 3. MOBILE: FULLSCREEN MENU MORPH ---
const mobileMenuToggle = document.getElementById('mobileMenuToggle');
const fullscreenMenu = document.getElementById('fullscreenMenu');
const fsCloseBtn = document.getElementById('fsCloseBtn');
let menuOpen = false;

const toggleMenu = () => {
  menuOpen = !menuOpen;
  const tl = gsap.timeline();
  if (menuOpen) {
    gsap.set(fullscreenMenu, { visibility: 'visible' });
    tl.to(fullscreenMenu, { clipPath: 'circle(150% at 50% 100%)', duration: 0.8, ease: 'power3.inOut' })
      .fromTo('.fs-link', { y: 50, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.5, ease: 'back.out(1.5)' }, "-=0.4");
    if (mobileMenuToggle) {
      const pText = mobileMenuToggle.querySelector('.pill-text');
      if (pText) pText.innerText = '[ X CLOSE ]';
    }
  } else {
    tl.to('.fs-link', { y: 20, opacity: 0, duration: 0.3 })
      .to(fullscreenMenu, {
        clipPath: 'circle(0% at 50% 100%)', duration: 0.6, ease: 'power3.inOut', onComplete: () => {
          gsap.set(fullscreenMenu, { visibility: 'hidden' });
        }
      });
    if (mobileMenuToggle) {
      const pText = mobileMenuToggle.querySelector('.pill-text');
      if (pText) pText.innerText = '[ ≡ MENU ]';
    }
  }
};

if (mobileMenuToggle) mobileMenuToggle.addEventListener('click', toggleMenu);
if (fsCloseBtn) fsCloseBtn.addEventListener('click', () => {
  if (menuOpen) toggleMenu();
});

// Close menu when clicking links
document.querySelectorAll('.menu-link').forEach(link => {
  link.addEventListener('click', () => {
    if (menuOpen) toggleMenu();
  });
});


// --- 4. TEXT SCRAMBLE REVEAL & LIQUID STRETCH ---
const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789✦★ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي';
class TextScramble {
  constructor(el) { this.el = el; this.chars = chars; this.update = this.update.bind(this); }
  setText(newText) {
    const oldText = this.el.innerText;
    const length = Math.max(oldText.length, newText.length);
    const promise = new Promise((resolve) => this.resolve = resolve);
    this.queue = [];
    for (let i = 0; i < length; i++) {
      this.queue.push({ from: oldText[i] || '', to: newText[i] || '', start: Math.floor(Math.random() * 40), end: Math.floor(Math.random() * 40) + Math.floor(Math.random() * 40) });
    }
    cancelAnimationFrame(this.frameRequest);
    this.frame = 0; this.update();
    return promise;
  }
  update() {
    let output = ''; let complete = 0;
    for (let i = 0, n = this.queue.length; i < n; i++) {
      let { from, to, start, end, char } = this.queue[i];
      if (this.frame >= end) { complete++; output += to; }
      else if (this.frame >= start) {
        if (!char || Math.random() < 0.28) { char = this.randomChar(); this.queue[i].char = char; }
        output += `<span class="dud">${char}</span>`;
      } else { output += from; }
    }
    this.el.innerHTML = output;
    if (complete === this.queue.length) this.resolve();
    else { this.frameRequest = requestAnimationFrame(this.update); this.frame++; }
  }
  randomChar() { return this.chars[Math.floor(Math.random() * this.chars.length)]; }
}

const scramblers = Array.from(document.querySelectorAll('.scramble-text')).map(el => {
  const originalText = el.innerText; el.innerText = '';
  return { instance: new TextScramble(el), text: originalText, el: el };
});

// Liquid Stretch Hover with HUD Data Scramble
const stretchLinks = document.querySelectorAll('.liquid-stretch-link');
const hudData = ["36.75° N, 3.05° E", "DZ-16000", "SYS_NODE:01", "ALGIERS_HUD", "31.95° N, 5.15° E"];

stretchLinks.forEach(link => {
  const originalText = link.getAttribute('data-text');
  let scrambleInterval;

  link.addEventListener('mouseenter', () => {
    gsap.to(link, { skewX: -15, scaleX: 1.1, duration: 0.3, ease: "power2.out" });

    let iterations = 0;
    scrambleInterval = setInterval(() => {
      link.innerText = hudData[Math.floor(Math.random() * hudData.length)];
      iterations++;
      if (iterations > 8) {
        clearInterval(scrambleInterval);
        link.innerText = hudData[Math.floor(Math.random() * hudData.length)];
      }
    }, 40);
  });

  link.addEventListener('mouseleave', () => {
    clearInterval(scrambleInterval);
    gsap.to(link, { skewX: 0, scaleX: 1, duration: 0.5, ease: "elastic.out(1, 0.3)" });
    link.innerText = originalText;
  });
});

// --- 4.5 FOUNDER SCRAMBLE HOVER ---
const founderScramblers = document.querySelectorAll('.founder-scramble');
founderScramblers.forEach(el => {
  const s = scramblers.find(o => o.el === el);
  if (s) {
    el.addEventListener('mouseenter', () => s.instance.setText(s.text));
  }
});


// --- 5. PRELOADER & INITIAL ANIMATION (SYSTEM BOOT & CLIP-FILL) ---
window.addEventListener('load', () => {
  gsap.set('.gs-reveal', { opacity: 0 });

  // Prepare Mobile Mask Reveals
  if (isTouch) {
    gsap.set('.mask-reveal', { clipPath: 'polygon(0 100%, 100% 100%, 100% 100%, 0 100%)' });
  }

  const preloader = document.getElementById('preloader');
  const progressText = document.getElementById('progressPercentage');
  const reactorProgress = document.getElementById('reactorProgress');
  const liquidChars = document.querySelectorAll('.liquid-char');
  const subtextEl = document.getElementById('preloaderSubtext');
  const bottomLeftEl = document.getElementById('preloaderBottomLeft');

  if (!preloader) return;

  // Instantiate text scramble on subtext
  let subtextScramble;
  if (subtextEl) {
    subtextScramble = new TextScramble(subtextEl);
  }

  let lastMilestone = -1;
  const milestones = [
    { threshold: 0, text: 'SYSTEM_BOOT_SEQUENCE...' },
    { threshold: 20, text: 'ESTABLISHING_NEURAL_LINK...' },
    { threshold: 45, text: 'SYNCING_OASIS_SENTINEL_V2...' },
    { threshold: 70, text: 'CALIBRATING_HYDRAULIC_SPINE...' },
    { threshold: 90, text: 'CORE_ORGANISM_ONLINE.' }
  ];

  // Dynamic compiler logs
  const systemLogs = [
    "[LOADING_CORE_SHADERS...]",
    "[COMPILING_WEBGL_PIPELINES...]",
    "[ESTABLISHING_NEURAL_LINK...]",
    "[SYNCING_OASIS_SENTINEL_V2...]",
    "[CALIBRATING_KINETICS...]",
    "[ENGAGING_BRONZE_SPINE...]",
    "[HEARTBEAT_ACTIVE_ORANGE...]",
    "[CALIBRATING_HYDRAULICS...]",
    "[MEM_CHECK: 0x7FFA21B // OK]",
    "[SYSTEM_LAUNCH_INITIATED]"
  ];

  let currentLogIdx = 0;
  let printedLogs = [];

  function updatePreloaderSubtext(p) {
    if (!subtextScramble) return;
    let targetMsg = '';
    for (let i = milestones.length - 1; i >= 0; i--) {
      if (p >= milestones[i].threshold) {
        targetMsg = milestones[i].text;
        break;
      }
    }
    if (targetMsg && lastMilestone !== targetMsg) {
      lastMilestone = targetMsg;
      subtextScramble.setText(targetMsg);
    }
  }

  const loadObj = { progress: 0 };
  gsap.to(loadObj, {
    progress: 100,
    duration: 3.0, // Buttery smooth speedometer roll
    ease: 'power2.out',
    onUpdate: () => {
      const p = Math.round(loadObj.progress);
      
      // 1. Roll speedometer percentage text
      if (progressText) progressText.textContent = `${String(p).padStart(2, '0')}%`;
      
      // 2. Sync Circular technical gauge SVG offset
      if (reactorProgress) {
        const circumference = 471.2;
        const offset = circumference - (p / 100) * circumference;
        reactorProgress.style.strokeDashoffset = offset;
      }

      // 3. Sync Liquid text character reveals bottom-to-top
      liquidChars.forEach(char => {
        char.style.setProperty('--clip-y', `${100 - p}%`);
      });
      
      // 4. Scrolling live terminal logs
      const targetLogIdx = Math.min(Math.floor(p / 10), systemLogs.length - 1);
      if (targetLogIdx >= currentLogIdx) {
        for (let idx = currentLogIdx; idx <= targetLogIdx; idx++) {
          printedLogs.push(systemLogs[idx]);
        }
        currentLogIdx = targetLogIdx + 1;
        if (bottomLeftEl) {
          bottomLeftEl.innerHTML = printedLogs.slice(-4).join("<br>");
        }
      }
      
      updatePreloaderSubtext(p);
    },
    onComplete: () => {
      // Cinematic High-Speed Split Panel Slide Exit
      const exitTl = gsap.timeline({
        onComplete: () => {
          preloader.style.display = 'none';
        }
      });
      
      exitTl
        .to('.preloader-center', {
          scale: 0.8,
          opacity: 0,
          filter: 'blur(15px)',
          duration: 0.6,
          ease: 'power3.in'
        })
        .to('.preloader-cell', {
          opacity: 0,
          duration: 0.4,
          ease: 'power2.in'
        }, '-=0.4')
        .to('#preloaderSplitLeft', {
          xPercent: -100,
          duration: 0.9,
          ease: 'power4.inOut'
        }, '-=0.2')
        .to('#preloaderSplitRight', {
          xPercent: 100,
          duration: 0.9,
          ease: 'power4.inOut'
        }, '-=0.9')
        .to(preloader, {
          opacity: 0,
          duration: 0.9,
          ease: 'power2.inOut'
        }, '-=0.9')
        .add(() => {
          scramblers.forEach(({ instance, text, el }) => {
            if (el.closest('.hero') || el.closest('.header')) instance.setText(text);
          });
        }, '-=0.6')
        .fromTo('.gs-reveal', 
          { y: 60, opacity: 0, filter: 'blur(10px)' }, 
          { y: 0, opacity: 1, filter: 'blur(0px)', duration: 1.1, stagger: 0.1, ease: 'power3.out' }, 
          '-=0.6'
        );
    }
  });
});


// --- 6. VELOCITY MARQUEE ---
const marqueeWrapper = document.querySelector('.marquee-wrapper');
let marqueeTween;
const isMobileSize = window.innerWidth < 640;
if (marqueeWrapper) {
  marqueeTween = gsap.to('.marquee-item', { xPercent: -100, repeat: -1, duration: isMobileSize ? 18 : 10, ease: "none" });
}

let heroMarqueeTween;
if (document.querySelector('.hero-marquee-wrapper')) {
  heroMarqueeTween = gsap.to('.hero-marquee-item', { xPercent: -100, repeat: -1, duration: isMobileSize ? 35 : 20, ease: "none" });

  // Parallax Entrance
  ScrollTrigger.create({
    trigger: '.hero-marquee-divider',
    start: "top bottom",
    end: "bottom top",
    scrub: true,
    animation: gsap.from('.hero-marquee-wrapper', { y: 100, scale: 0.95, ease: 'none' })
  });
}

// --- 7. SVG LIQUID DISPLACEMENT HOVER ---
if (!isTouch) {
  const displacementMap = document.querySelector('#liquid-map');
  const turbulence = document.querySelector('#liquid-filter feTurbulence');
  let liquidTween;

  document.querySelectorAll('.liquid-hover').forEach(target => {
    target.addEventListener('mouseenter', () => {
      gsap.to(displacementMap, { attr: { scale: 3 }, duration: 2, ease: 'power2.out' });
      liquidTween = gsap.to(turbulence, { attr: { baseFrequency: '0.03' }, duration: 15, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    });
    target.addEventListener('mouseleave', () => {
      gsap.to(displacementMap, { attr: { scale: 0 }, duration: 2, ease: 'power2.out' });
      if (liquidTween) liquidTween.kill();
      gsap.to(turbulence, { attr: { baseFrequency: '0.02' }, duration: 2 });
    });
  });
}

// --- 7.6 PALM TEXT BREATHING & HOVER FILL ---
// Cache actual computed stroke width once DOM is ready
const clamp2px = (() => {
  const el = document.getElementById('palmText');
  if (!el) return 3;
  return parseFloat(getComputedStyle(el).webkitTextStrokeWidth) || 3;
})();

(function initPalmLife() {
  const palmEl = document.getElementById('palmText');
  if (!palmEl) return;

  // 1. Slow ambient breathing — scale 1.0 → 1.03 → 1.0, 10s loop
  gsap.to(palmEl, {
    scale: 1.03,
    duration: 10,
    ease: 'sine.inOut',
    repeat: -1,
    yoyo: true,
    transformOrigin: 'center bottom'
  });

  // 2. Ultra-Smooth Fluid SVG Ripple
  const palmTurbulence = document.getElementById('palmRippleTurbulence');
  const palmDisplace = document.getElementById('palmRippleMap');

  if (palmTurbulence && palmDisplace) {
    gsap.to(palmTurbulence, {
      attr: { baseFrequency: '0.008 0.008' },
      duration: 25,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true
    });

    gsap.to(palmDisplace, {
      attr: { scale: 15 },
      duration: 20,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
      delay: 2
    });
  }

  // 3. Buttery hover: outline → solid white fill (power4.out, 0.6s)
  if (!isTouch) {
    let fillProgress = 0;
    let fillTween = null;

    palmEl.addEventListener('mouseenter', () => {
      if (fillTween) fillTween.kill();
      const startP = fillProgress;
      fillTween = gsap.to({ p: startP }, {
        p: 1,
        duration: 0.6,
        ease: 'power4.out',
        onUpdate() {
          fillProgress = this.targets()[0].p;
          palmEl.style.color = `rgba(255,255,255,${fillProgress})`;
          palmEl.style.webkitTextStroke = `${Math.max(0, clamp2px * (1 - fillProgress))}px white`;
        }
      });
    });

    palmEl.addEventListener('mouseleave', () => {
      if (fillTween) fillTween.kill();
      const startP = fillProgress;
      fillTween = gsap.to({ p: startP }, {
        p: 0,
        duration: 0.6,
        ease: 'power4.out',
        onUpdate() {
          fillProgress = this.targets()[0].p;
          palmEl.style.color = `rgba(255,255,255,${fillProgress})`;
          palmEl.style.webkitTextStroke = `${Math.max(0, clamp2px * (1 - fillProgress))}px white`;
        }
      });
    });
  }
})();

// --- 7.5 FLASHLIGHT MASK REVEAL ---
if (!isTouch) {
  document.querySelectorAll('.founder-img-wrap').forEach(wrap => {
    const colorImg = wrap.querySelector('.color-img');
    wrap.addEventListener('mousemove', (e) => {
      const rect = wrap.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (colorImg) colorImg.style.clipPath = `circle(150px at ${x}px ${y}px)`;
    });
    wrap.addEventListener('mouseleave', () => {
      if (colorImg) colorImg.style.clipPath = `circle(0px at 50% 50%)`;
    });
  });
}


// --- 8. SCROLL REVEALS, PARALLAX & MOBILE SNAP ---
gsap.utils.toArray('.parallax-img').forEach(img => {
  gsap.fromTo(img, { y: '-10%' }, { y: '10%', ease: 'none', scrollTrigger: { trigger: img.closest('.card-img-wrap'), start: 'top bottom', end: 'bottom top', scrub: true } });
});

// Founders (Duumvirate) Section Animation
const foundersSection = document.getElementById('founders');
if (foundersSection) {
  ScrollTrigger.create({
    trigger: foundersSection,
    start: "top 75%",
    onEnter: () => {
      const tl = gsap.timeline();

      // Glitch Effect Reveal
      foundersSection.classList.add('glitch-active');
      setTimeout(() => foundersSection.classList.remove('glitch-active'), 1000);

      // Scramble Title Effect
      document.querySelectorAll('.founder-scramble').forEach(el => {
        const finalString = el.getAttribute('data-scramble') || el.innerText;
        scrambleText(el, finalString, 1500);
      });

      // Slide profiles in
      tl.fromTo('.gs-profile-slide-left',
        { x: -150, opacity: 0 },
        { x: 0, opacity: 1, duration: 1.5, ease: 'power3.out' }
      )
        .fromTo('.gs-profile-slide-right',
          { x: 150, opacity: 0 },
          { x: 0, opacity: 1, duration: 1.5, ease: 'power3.out' },
          "-=1.2" // Overlap start
        )
        // Slow-Zoom Portrait Effect (Museum Grade)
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
        // Staggered Fade-in for Metadata Tags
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
}

if (!isTouch) {
  // Desktop Parallax Hover (Optional gentle lift, replacing full 3D tilt)
  document.querySelectorAll('.editorial-card').forEach(card => {
    const imgWrap = card.querySelector('.archive-mask');
    card.addEventListener('mouseenter', () => {
      if (imgWrap) gsap.to(imgWrap, { y: -5, duration: 0.5, ease: 'power2.out' });
    });
    card.addEventListener('mouseleave', () => {
      if (imgWrap) gsap.to(imgWrap, { y: 0, duration: 0.8, ease: 'elastic.out(1, 0.3)' });
    });
  });
}

// --- 5. EDITORIAL GALLERY REVEALS & PARALLAX ---
gsap.utils.toArray('.editorial-card').forEach(card => {
  const mask = card.querySelector('.shutter-mask');
  const img = card.querySelector('.archive-img');

  // Cinematic Shutter Mask & Color Fade
  if (mask && img) {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: card,
        start: "top 85%",
        end: "center center",
        scrub: 1.5 // Smooth lerp
      }
    });

    // Animate from inset(50%) to inset(0%) and grayscale(100%) to grayscale(0%)
    tl.fromTo(mask,
      { clipPath: 'inset(50%)' },
      { clipPath: 'inset(0%)', ease: "power2.inOut" }, 0
    )
      .to(img, { filter: 'grayscale(0%) contrast(105%)', ease: "power1.inOut" }, 0);
  }

  // Smooth 2D 'Floating in Oil' Image Parallax
  if (img) {
    gsap.fromTo(img,
      { yPercent: -15 }, // start slightly up
      {
        yPercent: 15,  // end slightly down
        ease: "none",
        scrollTrigger: {
          trigger: card,
          start: "top bottom",
          end: "bottom top",
          scrub: 1.5 // High lerp factor for oil feel
        }
      }
    );
  }
});

// ============================================
// FULLSCREEN VERTICAL SHOWCASE INTERACTIONS (HIGH-TECH EDITORIAL)
// ============================================
(function initShowcase() {
  const fsPanels = gsap.utils.toArray('.fs-panel');
  if (!fsPanels.length) return;

  const indicatorEl = document.getElementById('projectIndicator');
  const indicatorCurrent = document.getElementById('indicatorCurrent');
  const indicatorGhost = document.getElementById('indicatorGhost');
  const sideLabels = document.querySelectorAll('.showcase-side-label');
  const panelsContainer = document.getElementById('showcasePanels');

  // 1. Initialise backgrounds, spotlights & HUD corner text
  fsPanels.forEach((panel) => {
    const bg = panel.querySelector('.panel-bg');
    const spotlight = panel.querySelector('.panel-spotlight');
    if (bg) {
      gsap.set(bg, { backgroundColor: panel.dataset.color || '#0B0B0C' });
    }
    if (spotlight && panel.dataset.glow) {
      spotlight.style.setProperty('--glow-color', panel.dataset.glow);
      gsap.set(spotlight, { left: '50%', top: '50%' });
    }
  });

  // 2. Showcase viewport tracking (HUD fade in/out)
  ScrollTrigger.create({
    trigger: '#work',
    start: 'top 50%',
    end: 'bottom 50%',
    onEnter: () => {
      if (indicatorEl) indicatorEl.classList.add('visible');
      sideLabels.forEach(l => l.classList.add('visible'));
    },
    onLeave: () => {
      if (indicatorEl) indicatorEl.classList.remove('visible');
      sideLabels.forEach(l => l.classList.remove('visible'));
    },
    onEnterBack: () => {
      if (indicatorEl) indicatorEl.classList.add('visible');
      sideLabels.forEach(l => l.classList.add('visible'));
    },
    onLeaveBack: () => {
      if (indicatorEl) indicatorEl.classList.remove('visible');
      sideLabels.forEach(l => l.classList.remove('visible'));
    }
  });

  // helper: update progress numbers (both ghost & solid) with a premium glitch/rotation transition
  function setIndicator(num, dir) {
    if (indicatorCurrent) {
      gsap.to(indicatorCurrent, {
        opacity: 0, y: dir * -15, duration: 0.2,
        onComplete: () => {
          indicatorCurrent.textContent = String(num).padStart(2, '0');
          gsap.to(indicatorCurrent, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' });
        }
      });
    }
    if (indicatorGhost) {
      gsap.to(indicatorGhost, {
        opacity: 0, scale: 0.7, rotate: dir * -12, duration: 0.2,
        onComplete: () => {
          indicatorGhost.textContent = String(num).padStart(2, '0');
          gsap.to(indicatorGhost, { opacity: 1, scale: 1, rotate: 0, duration: 0.5, ease: 'back.out(1.5)' });
        }
      });
    }

    // Trigger transition glitch on container for 0.5s
    if (panelsContainer) {
      panelsContainer.classList.add('glitch-transition');
      setTimeout(() => {
        panelsContainer.classList.remove('glitch-transition');
      }, 500);
    }
  }

  // 3. Kinetic Typography (Scroll Velocity Skew)
  let skewProxy = { skew: 0 };
  const clampSkew = gsap.utils.clamp(-6, 6);

  ScrollTrigger.create({
    trigger: '#work',
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      let skew = clampSkew(self.getVelocity() / -350);
      if (Math.abs(skew) > Math.abs(skewProxy.skew)) {
        skewProxy.skew = skew;
        gsap.to(skewProxy, {
          skew: 0,
          duration: 0.8,
          ease: 'power3.out',
          overwrite: 'auto',
          onUpdate: () => {
            fsPanels.forEach(panel => {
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

  // 4. Per-panel triggers (Parallax, spotlight activation & text slide reveal)
  fsPanels.forEach((panel, i) => {
    const words = panel.querySelectorAll('.title-word');
    const bg = panel.querySelector('.panel-bg');
    const title = panel.querySelector('.panel-title');
    const frameWrapper = panel.querySelector('.panel-frame-wrapper');
    const techLabels = panel.querySelectorAll('.technical-label, .frame-hud');

    ScrollTrigger.create({
      trigger: panel,
      start: 'top center',
      end: 'bottom center',
      onEnter: () => {
        panel.classList.add('active');
        setIndicator(i + 1, 1);
        gsap.to(words, { y: 0, duration: 1.1, ease: 'power4.out', stagger: 0.06, overwrite: 'auto' });
        
        // Continuous color bleed
        const color = panel.dataset.color || '#0B0B0C';
        gsap.to(document.body, { '--bg-main': color, '--text-main': '#f4f1ea', duration: 0.8 });

        // Fast, crisp staggered fade-in & slide-up for HUD/Technical Labels
        gsap.fromTo(techLabels, 
          { opacity: 0, y: 15 },
          { 
            opacity: 1, 
            y: 0, 
            duration: 0.6, 
            stagger: 0.15, 
            ease: 'power2.out', 
            delay: 0.4, 
            overwrite: 'auto' 
          }
        );
      },
      onLeave: () => {
        panel.classList.remove('active');
        gsap.to(words, { y: '110%', duration: 0.6, ease: 'power3.in', stagger: 0.04, overwrite: 'auto' });
        
        // Reset labels on leave
        gsap.to(techLabels, { opacity: 0, y: 15, duration: 0.4, ease: 'power2.in', overwrite: 'auto' });
      },
      onEnterBack: () => {
        panel.classList.add('active');
        setIndicator(i + 1, -1);
        gsap.to(words, { y: 0, duration: 1.1, ease: 'power4.out', stagger: 0.06, overwrite: 'auto' });
        
        // Continuous color bleed
        const color = panel.dataset.color || '#0B0B0C';
        gsap.to(document.body, { '--bg-main': color, '--text-main': '#f4f1ea', duration: 0.8 });

        // Fast, crisp staggered fade-in & slide-up on enter back
        gsap.fromTo(techLabels, 
          { opacity: 0, y: 15 },
          { 
            opacity: 1, 
            y: 0, 
            duration: 0.6, 
            stagger: 0.15, 
            ease: 'power2.out', 
            delay: 0.4, 
            overwrite: 'auto' 
          }
        );
      },
      onLeaveBack: () => {
        panel.classList.remove('active');
        gsap.to(words, { y: '110%', duration: 0.6, ease: 'power3.in', stagger: 0.04, overwrite: 'auto' });
        
        // Reset labels on leave back
        gsap.to(techLabels, { opacity: 0, y: 15, duration: 0.4, ease: 'power2.in', overwrite: 'auto' });

        // If leaving the first panel backwards, smoothly transition background back to Sand theme
        if (i === 0) {
          gsap.to(document.body, { '--bg-main': '#f4f1ea', '--text-main': '#1a1a1a', duration: 0.8 });
        }
      }
    });

    // Subtly parallax title (horizontal) vs frame wrapper (vertical image)
    if (title && frameWrapper) {
      gsap.fromTo(title,
        { xPercent: -20 },
        {
          xPercent: 20,
          ease: 'none',
          scrollTrigger: { trigger: panel, start: 'top bottom', end: 'bottom top', scrub: true }
        }
      );
      gsap.fromTo(frameWrapper,
        { yPercent: -15 },
        {
          yPercent: 15,
          ease: 'none',
          scrollTrigger: { trigger: panel, start: 'top bottom', end: 'bottom top', scrub: true }
        }
      );
    }

    // Curtain reveal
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

  // 5. Scroll-locking Snap effect
  ScrollTrigger.create({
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

  // 6. Interactive Spotlight Follow, Viewfinder Proximity, 3D Tilt & Target Rotation Parallax
  if (!isTouch) {
    document.querySelectorAll('.viewfinder').forEach(frame => {
      const panel = frame.closest('.fs-panel');
      const spotlight = panel ? panel.querySelector('.panel-spotlight') : null;
      if (!panel) return;

      panel.addEventListener('mousemove', (e) => {
        const rect = panel.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        // A. Spotlight smooth cursor follow
        if (spotlight) {
          gsap.to(spotlight, { left: mx, top: my, duration: 0.8, ease: 'power2.out' });
        }

        // B. Viewfinder corner bracket proximity activation (adds pulsing '.near' class within 300px)
        const fRect = frame.getBoundingClientRect();
        const fx = fRect.left + fRect.width / 2;
        const fy = fRect.top + fRect.height / 2;
        const dist = Math.hypot(e.clientX - fx, e.clientY - fy);

        if (dist < 320) {
          frame.classList.add('near');
        } else {
          frame.classList.remove('near');
        }

        // C. Clean 3D Card tilt (subtle, max 4.5 degrees for pristine high-end look)
        const rx = ((e.clientY - rect.top - rect.height / 2) / (rect.height / 2)) * -4.5;
        const ry = ((e.clientX - rect.left - rect.width / 2) / (rect.width / 2)) * 4.5;
        gsap.to(frame, { rotateX: rx, rotateY: ry, transformPerspective: 1000, duration: 0.6, ease: 'power2.out' });

      });

      panel.addEventListener('mouseleave', () => {
        frame.classList.remove('near');
        gsap.to(frame, { rotateX: 0, rotateY: 0, duration: 1, ease: 'elastic.out(1, 0.4)' });
        if (spotlight) {
          gsap.to(spotlight, { left: '50%', top: '50%', duration: 1.5, ease: 'power2.out' });
        }
      });
    });
  }

  // 7. Dynamic Three.js 3D Showcase Models Engine (Tactile claymorphism/frosted glass masterpieces)
  function initThreeDShowcase() {
    // WebGL Three.js deactivated in favor of high-end Cinematic Editorial HTML elements
    return;
    fsPanels.forEach((panel, i) => {
      const container = panel.querySelector('.panel-canvas-container');
      if (!container) return;

      const width = container.clientWidth || 600;
      const height = container.clientHeight || 375;

      // Create Scene, Camera, Renderer
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.z = 6.0;

      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.appendChild(renderer.domElement);

      // Studio Lighting for high-end expensive look
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
      scene.add(ambientLight);

      const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
      dirLight1.position.set(5, 8, 4);
      scene.add(dirLight1);

      const dirLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
      dirLight2.position.set(-5, 4, -2);
      scene.add(dirLight2);

      // Color-matched Point Light for gorgeous custom rim glows
      const glowColorStr = panel.dataset.glow || "255,255,255";
      const glowColor = new THREE.Color(`rgb(${glowColorStr})`);
      const pointLight = new THREE.PointLight(glowColor, 3.5, 12);
      pointLight.position.set(-4, -3, 3);
      scene.add(pointLight);

      // Unique High-End Materials for each specific project
      let material;
      let geometry;
      let mesh;

      if (i === 0) {
        // Project 1: Self-Care DZ -> Translucent Pink-Pearl Organic Soap Bar

        // 1. Procedural Texture Canvas for elegant pink-pearl base + iridescent swirls + pearl dust
        const textureCanvas = document.createElement('canvas');
        textureCanvas.width = 512;
        textureCanvas.height = 512;
        const texCtx = textureCanvas.getContext('2d');
        texCtx.fillStyle = '#d3738aff'; // Sophisticated pastel pink base
        texCtx.fillRect(0, 0, 512, 512);

        // Add soft pearlescent cream/pink poured swirls
        for (let k = 0; k < 6; k++) {
          const grad = texCtx.createRadialGradient(
            Math.random() * 512, Math.random() * 512, 10,
            Math.random() * 512, Math.random() * 512, 120 + Math.random() * 200
          );
          grad.addColorStop(0, 'rgba(255, 253, 245, 0.65)'); // Shimmering cream
          grad.addColorStop(0.5, 'rgba(255, 200, 210, 0.3)'); // Rose blush
          grad.addColorStop(1, 'rgba(45, 27, 34, 0)');
          texCtx.fillStyle = grad;
          texCtx.fillRect(0, 0, 512, 512);
        }

        // Add suspended organic pearl dust particles
        for (let j = 0; j < 600; j++) {
          const x = Math.random() * 512;
          const y = Math.random() * 512;
          const size = 0.8 + Math.random() * 2.2;
          const opacity = 0.4 + Math.random() * 0.6;
          // Pearl dust ranges from pure white to soft lavender-pink
          texCtx.fillStyle = Math.random() > 0.5
            ? `rgba(255, 255, 255, ${opacity})`
            : `rgba(240, 200, 255, ${opacity})`;

          texCtx.beginPath();
          texCtx.arc(x, y, size, 0, Math.PI * 2);
          texCtx.fill();
        }

        const soapTexture = new THREE.CanvasTexture(textureCanvas);

        // 2. Procedural Bump Map for debossed beveled "SOAP" text
        const bumpCanvas = document.createElement('canvas');
        bumpCanvas.width = 512;
        bumpCanvas.height = 512;
        const bumpCtx = bumpCanvas.getContext('2d');
        bumpCtx.fillStyle = '#ffffff';
        bumpCtx.fillRect(0, 0, 512, 512);

        bumpCtx.font = '900 130px "Space Grotesk", sans-serif';
        bumpCtx.textAlign = 'center';
        bumpCtx.textBaseline = 'middle';
        bumpCtx.fillStyle = '#555555';
        bumpCtx.shadowColor = '#000000';
        bumpCtx.shadowBlur = 14;
        bumpCtx.fillText('SOAP', 256, 256);

        const soapBumpTexture = new THREE.CanvasTexture(bumpCanvas);

        // 3. Physical Material Tuning for glass-like Translucent Pink Pearl
        material = new THREE.MeshPhysicalMaterial({
          map: soapTexture,
          bumpMap: soapBumpTexture,
          bumpScale: -0.12, // Inverted bump for debossing
          roughness: 0.16,
          metalness: 0.05, // Subtle pearlescent metallic sheen
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          transmission: 0.75, // Translucent soap body
          thickness: 2.0, // Subsurface depth scatter
          ior: 1.55, // Pearl-like refractive index
          side: THREE.DoubleSide
        });

        // 4. Oval Pillowy Soap Geometry
        geometry = new THREE.SphereGeometry(1.4, 64, 64);
        const pos = geometry.attributes.position;
        for (let j = 0; j < pos.count; j++) {
          let x = pos.getX(j);
          let y = pos.getY(j);
          let z = pos.getZ(j);

          // Shape into the approved artisanal oval soap bar
          pos.setX(j, x * 1.55);
          pos.setY(j, y * 1.05);
          pos.setZ(j, z * 0.58);
        }
        geometry.computeVertexNormals();
        mesh = new THREE.Mesh(geometry, material);
      } else if (i === 1) {
        // Project 2: Palais Atlas -> Highly Reflective Golden Arch
        material = new THREE.MeshPhysicalMaterial({
          color: 0xf3c63f, // Warm rich architectural gold
          roughness: 0.12,
          metalness: 0.95, // Brilliant, mirror-like metallic reflection
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          side: THREE.DoubleSide
        });

        // Create a custom architectural Golden Arch Group
        const archGroup = new THREE.Group();

        // Arch top curved half-torus
        const topGeom = new THREE.TorusGeometry(1.0, 0.2, 32, 64, Math.PI);
        const topMesh = new THREE.Mesh(topGeom, material);
        archGroup.add(topMesh);

        // Left pillar column
        const pillarGeom = new THREE.CylinderGeometry(0.2, 0.2, 1.2, 32);
        const leftPillar = new THREE.Mesh(pillarGeom, material);
        leftPillar.position.set(-1.0, -0.6, 0);
        archGroup.add(leftPillar);

        // Right pillar column
        const rightPillar = new THREE.Mesh(pillarGeom, material);
        rightPillar.position.set(1.0, -0.6, 0);
        archGroup.add(rightPillar);

        // Plinth museum-style base
        const baseGeom = new THREE.BoxGeometry(2.6, 0.15, 0.8);
        const baseMesh = new THREE.Mesh(baseGeom, material);
        baseMesh.position.set(0, -1.2, 0);
        archGroup.add(baseMesh);

        mesh = archGroup;
      } else if (i === 2) {
        // Project 3: Brew & Bliss -> Minimalist Terracotta Clay Coffee Bean
        material = new THREE.MeshPhysicalMaterial({
          color: 0xc35237, // Matte terracotta brown
          roughness: 0.95, // Extremely matte raw clay texture
          metalness: 0.0,
          clearcoat: 0.0,
          side: THREE.DoubleSide
        });

        geometry = new THREE.SphereGeometry(1.35, 64, 64);
        const pos = geometry.attributes.position;
        for (let j = 0; j < pos.count; j++) {
          let x = pos.getX(j);
          let y = pos.getY(j);
          let z = pos.getZ(j);
          // Squash along X, Elongate along Y
          pos.setX(j, x * 0.75);
          pos.setY(j, y * 1.22);
          // Central split crease down the front
          if (z > 0.1 && Math.abs(x) < 0.18) {
            pos.setZ(j, z - 0.28 + Math.abs(x) * 0.55);
          }
        }
        geometry.computeVertexNormals();
        mesh = new THREE.Mesh(geometry, material);
      } else {
        // Project 4: Regency Watch -> Load Professional 3D FBX Watch Model
        
        // 1. Generate a dynamic "Studio Preset" Environment CubeMap for premium reflections
        const drawEnvFace = (color1, color2) => {
          const canvas = document.createElement('canvas');
          canvas.width = 128;
          canvas.height = 128;
          const ctx = canvas.getContext('2d');
          const grad = ctx.createLinearGradient(0, 0, 128, 128);
          grad.addColorStop(0, color1);
          grad.addColorStop(1, color2);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 128, 128);
          return canvas.toDataURL();
        };

        const px = drawEnvFace('#1a1a1a', '#333333');
        const nx = drawEnvFace('#1a1a1a', '#222222');
        const py = drawEnvFace('#ffffff', '#cccccc'); // Overhead softbox
        const ny = drawEnvFace('#111111', '#000000'); // Floor
        const pz = drawEnvFace('#2a2319', '#140f09'); // Warm gold side cards
        const nz = drawEnvFace('#1a1a1a', '#222222');

        const envMap = new THREE.CubeTextureLoader().load([px, nx, py, ny, pz, nz]);
        envMap.mapping = THREE.CubeReflectionMapping;
        scene.environment = envMap; // Apply globally to scene

        // 2. Extra High-Intensity Lights for shiny specular peaks
        const watchDirLight = new THREE.DirectionalLight(0xffffff, 1.8);
        watchDirLight.position.set(4, 5, 8);
        scene.add(watchDirLight);

        const watchSpotLight = new THREE.SpotLight(0xfff5e6, 3.0, 15, Math.PI / 4, 0.5, 1);
        watchSpotLight.position.set(-3, 6, 5);
        scene.add(watchSpotLight);

        // 3. Load Normal Maps
        const textureLoader = new THREE.TextureLoader();
        const beltNormal = textureLoader.load('assets/models/textures/TEXTURE/WATCH BELT/NORMAL.png');
        const clipNormal = textureLoader.load('assets/models/textures/TEXTURE/clip/NORMAL.png');

        const watchGroup = new THREE.Group();
        mesh = watchGroup;

        // 4. Asynchronously load the watch model
        const fbxLoader = new THREE.FBXLoader();
        fbxLoader.load('assets/models/watch.fbx', (fbx) => {
          fbx.traverse((child) => {
            if (child.isMesh) {
              const name = child.name.toLowerCase();
              if (child.material) {
                const materials = Array.isArray(child.material) ? child.material : [child.material];
                materials.forEach((mat) => {
                  // Construct highly reflective physical material
                  const newMat = new THREE.MeshPhysicalMaterial({
                    color: mat.color ? mat.color.clone() : new THREE.Color(0xdddddd),
                    map: mat.map || null,
                    roughness: 0.15,
                    metalness: 0.85,
                    clearcoat: 1.0,
                    clearcoatRoughness: 0.05,
                    side: THREE.DoubleSide
                  });

                  // Intelligently parse sub-mesh names for luxury materials mapping
                  if (name.includes('belt') || name.includes('strap') || name.includes('leather')) {
                    newMat.normalMap = beltNormal;
                    newMat.roughness = 0.65; // Matte leather
                    newMat.metalness = 0.0;
                    newMat.color.setHex(0x5d4037); // Sophisticated Brown Leather color
                  } else if (name.includes('clip') || name.includes('clasp') || name.includes('rivet') || name.includes('buckle')) {
                    newMat.normalMap = clipNormal;
                    newMat.metalness = 1.0;
                    newMat.roughness = 0.12;
                  } else if (name.includes('glass') || name.includes('crystal') || name.includes('lens')) {
                    newMat.transparent = true;
                    newMat.opacity = 0.35;
                    newMat.transmission = 0.9;
                    newMat.thickness = 0.15;
                    newMat.ior = 1.5;
                    newMat.metalness = 0.05;
                    newMat.roughness = 0.01;
                  } else if (name.includes('gold') || name.includes('dial') || name.includes('marker') || name.includes('accent')) {
                    newMat.color.setHex(0xd4af37); // Sahara Gold
                    newMat.metalness = 1.0;
                    newMat.roughness = 0.15;
                  } else if (name.includes('steel') || name.includes('case') || name.includes('bezel') || name.includes('crown')) {
                    newMat.color.setHex(0xdddddd);
                    newMat.metalness = 1.0;
                    newMat.roughness = 0.1;
                  }

                  child.material = newMat;
                });
              }
            }
          });

          // 5. Automatically Center and Scale Model
          const box = new THREE.Box3().setFromObject(fbx);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());

          fbx.position.sub(center); // Translate local geometry center to pivot point

          const maxDim = Math.max(size.x, size.y, size.z);
          const scale = 2.4 / maxDim; // Fit beautifully in 3D viewfinder bounds
          fbx.scale.set(scale, scale, scale);

          // Add to our main group
          watchGroup.add(fbx);
          watchGroup.watchModel = fbx;

        }, undefined, (error) => {
          console.error("Error loading watch FBX model:", error);
        });
      }

      scene.add(mesh);

      // Initialize base position and animation properties
      mesh.basePositionY = -3.5; // Start low for vertical curtain-reveal
      mesh.position.y = -3.5;
      mesh.scale.set(0, 0, 0); // Scale up elastically on ScrollTrigger entry

      mesh.targetRotationX = 0;
      mesh.targetRotationY = 0;
      mesh.dragRotationX = 0;
      mesh.dragRotationY = 0;
      mesh.baseRotationX = mesh.rotation.x;
      mesh.baseRotationY = mesh.rotation.y;
      mesh.baseRotationZ = mesh.rotation.z;

      // Expose mesh to parent viewfinder element for hover integrations
      const frame = panel.querySelector('.viewfinder');
      if (frame) {
        frame.threeModel = mesh;
      }

      // A. Fly-in scaling transition triggered by ScrollTrigger entry
      ScrollTrigger.create({
        trigger: panel,
        start: 'top 40%',
        onEnter: () => {
          gsap.to(mesh.scale, { x: 1.0, y: 1.0, z: 1.0, duration: 1.5, ease: "elastic.out(1, 0.55)" });
        },
        onEnterBack: () => {
          gsap.to(mesh.scale, { x: 1.0, y: 1.0, z: 1.0, duration: 1.5, ease: "elastic.out(1, 0.55)" });
        },
        onLeave: () => {
          gsap.to(mesh.scale, { x: 0, y: 0, z: 0, duration: 0.6, ease: "power2.in" });
        },
        onLeaveBack: () => {
          gsap.to(mesh.scale, { x: 0, y: 0, z: 0, duration: 0.6, ease: "power2.in" });
        }
      });

      // B. ScrollTrigger-Linked curtain-reveal (Vertical slide sliding up into position)
      gsap.fromTo(mesh,
        { basePositionY: -3.5 },
        {
          basePositionY: 0,
          ease: "none",
          scrollTrigger: {
            trigger: panel,
            start: "top bottom",
            end: "top top",
            scrub: 0.5,
          }
        }
      );

      // C. ScrollTrigger-Linked curtain-reveal leaving (Vertical slide sliding up and out of view)
      gsap.fromTo(mesh,
        { basePositionY: 0 },
        {
          basePositionY: 3.5,
          ease: "none",
          scrollTrigger: {
            trigger: panel,
            start: "bottom bottom",
            end: "bottom top",
            scrub: 0.5,
          }
        }
      );

      // D. Emulated Drei PresentationControls: Interactive Click-and-Drag rotation
      let isDragging = false;
      let previousMousePosition = { x: 0, y: 0 };
      const domEl = renderer.domElement;

      domEl.style.cursor = 'grab';

      function handleDragStart(clientX, clientY) {
        isDragging = true;
        domEl.style.cursor = 'grabbing';
        previousMousePosition = { x: clientX, y: clientY };
      }

      function handleDragMove(clientX, clientY) {
        if (!isDragging) return;
        const deltaX = clientX - previousMousePosition.x;
        const deltaY = clientY - previousMousePosition.y;

        mesh.dragRotationY += deltaX * 0.008;
        mesh.dragRotationX += deltaY * 0.008;

        previousMousePosition = { x: clientX, y: clientY };
      }

      function handleDragEnd() {
        isDragging = false;
        domEl.style.cursor = 'grab';
      }

      domEl.addEventListener('mousedown', (e) => {
        handleDragStart(e.clientX, e.clientY);
      });

      window.addEventListener('mousemove', (e) => {
        handleDragMove(e.clientX, e.clientY);
      });

      window.addEventListener('mouseup', () => {
        handleDragEnd();
      });

      domEl.addEventListener('touchstart', (e) => {
        if (e.touches.length > 0) {
          handleDragStart(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });

      window.addEventListener('touchmove', (e) => {
        if (e.touches.length > 0) {
          handleDragMove(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });

      window.addEventListener('touchend', () => {
        handleDragEnd();
      });

      // Renderer Render Tick Loop
      const clock = new THREE.Clock();
      function render() {
        requestAnimationFrame(render);

        // Throttle rendering: Only run calculations and draw frames when parent panel is active in viewport
        if (!panel.classList.contains('active')) return;

        const time = clock.getElapsedTime();

        // 1. Organic Blob Waving Vertices Algorithm (P1)
        if (i === 0 && mesh.initialPositions) {
          const pos = geometry.attributes.position;
          const initPos = mesh.initialPositions;
          for (let j = 0; j < pos.count; j++) {
            const x = initPos.getX(j);
            const y = initPos.getY(j);
            const z = initPos.getZ(j);
            const wave = Math.sin(x * 1.8 + time * 2.2) * 0.12 + Math.cos(y * 1.8 + time * 1.8) * 0.12 + Math.sin(z * 1.5 + time * 2.0) * 0.08;
            pos.setX(j, x + (x / 1.5) * wave);
            pos.setY(j, y + (y / 1.5) * wave);
            pos.setZ(j, z + (z / 1.5) * wave);
          }
          geometry.computeVertexNormals();
          pos.needsUpdate = true;
        }

        // 2. Continuous Anti-gravity floating oscillation (Float feature)
        const floatOffset = Math.sin(time * 1.6) * 0.16;
        const floatRotationX = Math.sin(time * 0.8) * 0.05;

        // Combine ScrollTrigger-driven Y-position with floating Y-offset
        mesh.position.y = mesh.basePositionY + floatOffset;

        // 3. PresentationControls: Elastic Spring-Back when not dragging
        if (!isDragging) {
          mesh.dragRotationX += (0 - mesh.dragRotationX) * 0.08;
          mesh.dragRotationY += (0 - mesh.dragRotationY) * 0.08;
        }

        // 4. Combine base rotation, continuous float rotation, mouse parallax, and drag rotation
        if (i === 0) {
          mesh.rotation.y = time * 0.12 + mesh.targetRotationY + mesh.dragRotationY;
          mesh.rotation.x = time * 0.08 + mesh.targetRotationX + mesh.dragRotationX + floatRotationX;
        } else if (i === 1) {
          mesh.rotation.y = time * 0.16 + mesh.targetRotationY + mesh.dragRotationY;
          mesh.rotation.x = mesh.baseRotationX + mesh.targetRotationX + mesh.dragRotationX + floatRotationX;
        } else if (i === 2) {
          mesh.rotation.y = time * 0.15 + mesh.targetRotationY + mesh.dragRotationY;
          mesh.rotation.x = time * 0.1 + mesh.targetRotationX + mesh.dragRotationX + floatRotationX;
        } else {
          mesh.rotation.y = time * 0.15 + mesh.targetRotationY + mesh.dragRotationY;
          mesh.rotation.x = mesh.baseRotationX + mesh.targetRotationX + mesh.dragRotationX + floatRotationX;
          
          // Animate Watch Hands (Hour, Minute, Second) mechanically rotating clockwise
          if (mesh.hourHand && mesh.minuteHand && mesh.secondHand) {
            mesh.hourHand.rotation.z = -time * 0.015;
            mesh.minuteHand.rotation.z = -time * 0.18;
            mesh.secondHand.rotation.z = -time * 1.08; // Sweeping second hand
          }
        }

        renderer.render(scene, camera);
      }
      render();

      // Handle viewport resize actions
      window.addEventListener('resize', () => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
    });
  }

  // Check if THREE library loaded correctly and initialise
  if (typeof THREE !== 'undefined') {
    initThreeDShowcase();
  }
})();

gsap.utils.toArray('.gs-reveal').forEach(function (elem) {
  // Don't apply generic reveal to the massive CTA if we want it to be distinct, but it's fine for now.
  ScrollTrigger.create({
    trigger: elem,
    start: "top 85%",
    onEnter: function () {
      gsap.fromTo(elem, { y: 100, autoAlpha: 0 }, {
        duration: 1.2, y: 0, autoAlpha: 1,
        ease: "expo.out", overwrite: "auto"
      });
    }
  });
});

// --- 5B. MASK REVEAL (EXHIBITION GALLERY) ---
gsap.utils.toArray('.mask-reveal').forEach(wrap => {
  gsap.fromTo(wrap,
    { clipPath: 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)' },
    {
      clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
      ease: "none",
      scrollTrigger: {
        trigger: wrap,
        start: "top 95%",
        end: "center center",
        scrub: true
      }
    }
  );
});

// Scroll Reveals & Masks
gsap.utils.toArray('.gs-reveal').forEach((elem) => {
  if (!elem.closest('.hero')) {
    ScrollTrigger.create({
      trigger: elem,
      start: "top 85%",
      onEnter: () => {
        gsap.fromTo(elem, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', overwrite: "auto" });

        // Staggered Diagonal Mask Reveal for mobile
        if (isTouch && elem.classList.contains('snap-item')) {
          const maskTarget = elem.querySelector('.mask-reveal');
          if (maskTarget) gsap.to(maskTarget, { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', duration: 1.2, ease: 'power4.out', delay: 0.2 });
        }

        // Scramble on Scroll
        if (elem.classList.contains('scramble-text')) {
          const s = scramblers.find(o => o.el === elem);
          if (s) s.instance.setText(s.text);
        } else {
          elem.querySelectorAll('.scramble-text').forEach(child => {
            const s = scramblers.find(o => o.el === child);
            if (s) s.instance.setText(s.text);
          });
        }
      },
      once: true
    });
  }
});


// --- 9. DYNAMIC THEME BLEEDING (Scroll Color Mapping) ---
const themeTargets = gsap.utils.toArray('[data-bg-color]');
themeTargets.forEach(target => {
  const color = target.getAttribute('data-bg-color');
  const textColor = (color === '#1a1a1a') ? '#f4f1ea' : '#1a1a1a';
  ScrollTrigger.create({
    trigger: target,
    start: "top 50%",
    end: "bottom 50%",
    onEnter: () => gsap.to(document.body, { '--bg-main': color, '--text-main': textColor, duration: 0.8 }),
    onEnterBack: () => gsap.to(document.body, { '--bg-main': color, '--text-main': textColor, duration: 0.8 }),
  });
});

// Reset theme on top hero
ScrollTrigger.create({
  trigger: '.hero',
  start: "top top",
  end: "bottom 50%",
  onEnterBack: () => gsap.to(document.body, { '--bg-main': '#f4f1ea', '--text-main': '#1a1a1a', duration: 0.8 }),
});


// --- 10. SCROLL PROGRESS BAR ---
const progressBar = document.getElementById('scroll-progress');

lenis.on('scroll', (e) => {
  const percent = Math.round(e.progress * 100);
  
  // 1. Horizontal track progress
  if (progressBar) progressBar.style.width = `${percent}%`;
});


// --- 11. GYROSCOPE (DEVICE ORIENTATION) PARALLAX ---
let gyroEnabled = false;

function requestGyro() {
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    DeviceOrientationEvent.requestPermission()
      .then(response => {
        if (response == 'granted') {
          window.addEventListener('deviceorientation', handleGyro);
          gyroEnabled = true;
        }
      })
      .catch(console.error);
  } else {
    // Non-iOS 13+ devices
    window.addEventListener('deviceorientation', handleGyro);
    gyroEnabled = true;
  }
}

function handleGyro(event) {
  // beta: front to back (-180 to 180) -> map to Y
  // gamma: left to right (-90 to 90) -> map to X
  let x = event.gamma || 0;
  let y = event.beta || 0;

  // Clamp values
  if (x > 90) x = 90; if (x < -90) x = -90;
  if (y > 90) y = 90; if (y < -90) y = -90;

  // Normalize to -1 to 1 range
  gyro.x = x / 45;
  gyro.y = y / 45;
}

// Request permission on first interaction
document.body.addEventListener('click', () => {
  if (isTouch && !gyroEnabled) requestGyro();
}, { once: true });


// --- 12. CENTRALIZED RAF RENDER LOOP (PARALLAX & CURSOR) ---
const palmImg = document.getElementById('palmImg');
let currentPalmX = 0;
let currentPalmY = 0;
let time = 0;

const fpsCounterEl = document.getElementById('fpsCounter');
let frames = 0;
let lastFpsTime = performance.now();
let currentFps = 60;

function centralRenderLoop() {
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

  // 1. Desktop Lerp Cursor & Trails
  if (!isTouch) {
    let innerLerp = (cursorDot && cursorDot.classList.contains('view-project-mode')) ? 0.05 : 0.15;
    cursorOuter.x = lerp(cursorOuter.x, mouse.x, 0.1); // Outer glow follows slightly slower
    cursorOuter.y = lerp(cursorOuter.y, mouse.y, 0.1);
    cursorInner.x = lerp(cursorInner.x, mouse.x, innerLerp);  // Magnetic lag over projects
    cursorInner.y = lerp(cursorInner.y, mouse.y, innerLerp);

    if (cursorGlow && cursorDot) {
      cursorGlow.style.transform = `translate3d(calc(${cursorOuter.x}px - 50%), calc(${cursorOuter.y}px - 50%), 0)`;
      cursorDot.style.transform = `translate3d(calc(${cursorInner.x}px - 50%), calc(${cursorInner.y}px - 50%), 0)`;
    }

    // Cascading Cursor Trails Lerp (subtle & fluid)
    if (typeof trail1Pos !== 'undefined') {
      trail1Pos.x = lerp(trail1Pos.x, cursorInner.x, 0.35);
      trail1Pos.y = lerp(trail1Pos.y, cursorInner.y, 0.35);
      trail2Pos.x = lerp(trail2Pos.x, trail1Pos.x, 0.35);
      trail2Pos.y = lerp(trail2Pos.y, trail1Pos.y, 0.35);
      trail3Pos.x = lerp(trail3Pos.x, trail2Pos.x, 0.35);
      trail3Pos.y = lerp(trail3Pos.y, trail2Pos.y, 0.35);

      const t1 = document.getElementById('trail-1');
      const t2 = document.getElementById('trail-2');
      const t3 = document.getElementById('trail-3');

      if (t1) t1.style.transform = `translate3d(calc(${trail1Pos.x}px - 50%), calc(${trail1Pos.y}px - 50%), 0)`;
      if (t2) t2.style.transform = `translate3d(calc(${trail2Pos.x}px - 50%), calc(${trail2Pos.y}px - 50%), 0)`;
      if (t3) t3.style.transform = `translate3d(calc(${trail3Pos.x}px - 50%), calc(${trail3Pos.y}px - 50%), 0)`;
    }
  }

  // Organic Mouse-Tilt update on the Contact section container
  if (typeof contactTiltUpdate === 'function') {
    contactTiltUpdate();
  }

  // 2. Velocity Marquee Skew & Speed
  if (marqueeTween || heroMarqueeTween) {
    const velocity = lenis.velocity || 0;
    const mappedVelocity = Math.abs(velocity) / 50;
    const targetTimeScale = 1 + mappedVelocity;

    if (marqueeTween) {
      marqueeTween.timeScale(lerp(marqueeTween.timeScale(), targetTimeScale, 0.1));
      const skewAmount = velocity * -0.05;
      gsap.set('.marquee-wrapper', { skewX: lerp(gsap.getProperty('.marquee-wrapper', 'skewX') || 0, skewAmount, 0.1) });
    }
    if (heroMarqueeTween) {
      heroMarqueeTween.timeScale(lerp(heroMarqueeTween.timeScale(), targetTimeScale, 0.1));
      const skewAmount = velocity * -0.02;
      gsap.set('.hero-marquee-wrapper', { skewX: lerp(gsap.getProperty('.hero-marquee-wrapper', 'skewX') || 0, skewAmount, 0.1) });
    }
  }

  // 3. 2D Image Parallax (Replacing 3D Engine)
  if (palmImg) {
    // Base anti-gravity float
    const floatY = Math.sin(time * 0.5) * 15;

    // Calculate target based on mouse (desktop) or gyro (mobile)
    let targetX = 0; let targetY = 0;

    if (isTouch && gyroEnabled) {
      targetX = gyro.x * 30; // Move 30px based on tilt
      targetY = gyro.y * 30;
    } else if (!isTouch) {
      targetX = ((mouse.x - window.innerWidth / 2) / window.innerWidth) * 40;
      targetY = ((mouse.y - window.innerHeight / 2) / window.innerHeight) * 40;
    }

    currentPalmX = lerp(currentPalmX, targetX, 0.05);
    currentPalmY = lerp(currentPalmY, targetY + floatY, 0.05);

    gsap.set(palmImg, { x: currentPalmX, y: currentPalmY });
  }

  // 4. Generic Depth Parallax
  let px = 0; let py = 0;
  if (isTouch && gyroEnabled) {
    px = gyro.x * 50;
    py = gyro.y * 50;
  } else if (!isTouch) {
    px = ((mouse.x - window.innerWidth / 2) / window.innerWidth) * 100;
    py = ((mouse.y - window.innerHeight / 2) / window.innerHeight) * 100;
  }
  globalParallaxX = lerp(globalParallaxX, px, 0.05);
  globalParallaxY = lerp(globalParallaxY, py, 0.05);

  document.querySelectorAll('.parallax-layer').forEach(layer => {
    const speed = parseFloat(layer.getAttribute('data-parallax')) || 0.05;
    gsap.set(layer, { x: globalParallaxX * speed * 10, y: globalParallaxY * speed * 10 });
  });

  // Removed velocity skew for pure 2D editorial flat aesthetic

  requestAnimationFrame(centralRenderLoop);
}

// HUD Updates
document.addEventListener('mousemove', (e) => {
  if (!isTouch) {
    const hudX = document.getElementById('hud-x');
    const hudY = document.getElementById('hud-y');
    if (hudX && hudY) {
      hudX.innerText = (e.clientX / window.innerWidth * 100).toFixed(2);
      hudY.innerText = (e.clientY / window.innerHeight * 100).toFixed(2);
    }
  }
});

// Neural SVG Dash Pulse
gsap.to('.neural-path', {
  strokeDashoffset: -20,
  duration: 1,
  repeat: -1,
  ease: 'none'
});

// CPU Waveform Animation
document.querySelectorAll('.cpu-waveform').forEach(waveform => {
  const bars = waveform.querySelectorAll('.cpu-bar');
  bars.forEach(bar => {
    gsap.to(bar, {
      height: () => 20 + Math.random() * 80 + '%',
      duration: 0.2 + Math.random() * 0.3,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    });
  });
});

// Live Terminal Logic
const terminalMessages = [
  "[INIT_SUCCESS] Neural bridge established.",
  "[SYNCING_VISION...] Downloading architecture.",
  "[WARNING] High aesthetic load detected.",
  "> Analyzing brutalist geometries...",
  "> Recompiling global strategy...",
  "[NODE_01] Latency: 0.02ms. Optimal.",
  "[NODE_02] Expansion rate: 100%."
];

function pushTerminalMessage(terminalId) {
  const term = document.getElementById(terminalId);
  if (!term) return;
  const line = document.createElement('div');
  line.className = 'terminal-line';
  line.innerText = terminalMessages[Math.floor(Math.random() * terminalMessages.length)];
  term.appendChild(line);
  if (term.children.length > 3) {
    term.removeChild(term.firstChild);
  }
}

// Dynamic Position Tracker Logic
const trackerScroll = document.getElementById('tracker-scroll');
const trackerLocation = document.getElementById('tracker-location');
const sections = [
  { id: 'hero', text: 'LOCATION: 01_ROOTS // PROTOCOL: INIT' },
  { id: 'founders', text: 'LOCATION: 02_CORE // PROTOCOL: ARCHITECT' },
  { id: 'work', text: 'LOCATION: 03_ARCHIVE // PROTOCOL: VISUAL' }
];

window.addEventListener('scroll', () => {
  // Update Scroll Percentage
  const scrollHeight = document.body.scrollHeight - window.innerHeight;
  const scrollPercent = scrollHeight > 0 ? Math.round((window.scrollY / scrollHeight) * 100) : 0;
  if (trackerScroll) {
    trackerScroll.innerText = `SCRL: ${scrollPercent.toString().padStart(2, '0')}%`;
  }

  // Update Location Text based on current section
  let currentSection = sections[0].text;
  for (let i = sections.length - 1; i >= 0; i--) {
    const el = document.getElementById(sections[i].id);
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight / 2) {
        currentSection = sections[i].text;
        break;
      }
    }
  }

  if (trackerLocation && trackerLocation.innerText !== currentSection) {
    trackerLocation.innerText = currentSection;
  }
});

// Text Scramble Reveal
function scrambleText(element, finalString, duration = 1500) {
  const chars = '!<>-_\\\\/[]{}—=+*^?#________';
  let start = null;

  function step(timestamp) {
    if (!start) start = timestamp;
    const progress = timestamp - start;
    const ratio = Math.min(progress / duration, 1);

    let result = '';
    for (let i = 0; i < finalString.length; i++) {
      if (finalString[i] === ' ') {
        result += ' ';
        continue;
      }
      if (ratio >= (i / finalString.length)) {
        result += finalString[i];
      } else {
        result += chars[Math.floor(Math.random() * chars.length)];
      }
    }

    element.innerText = result;

    if (progress < duration) {
      window.requestAnimationFrame(step);
    } else {
      element.innerText = finalString;
    }
  }

  window.requestAnimationFrame(step);
}

// ======================================================
// PORTRAIT FLASHLIGHT REVEAL SYSTEM
// ======================================================
(function () {
  const RADIUS = 120; // px — size of the color reveal circle

  document.querySelectorAll('.founder-img-wrap').forEach(wrap => {
    const colorImg = wrap.querySelector('.color-img');
    const baseImg = wrap.querySelector('.base-img');
    const profile = wrap.closest('.founder-profile');
    let rafId = null;
    let mouseX = 0;
    let mouseY = 0;
    let currentX = 0;
    let currentY = 0;
    let isHovered = false;

    // Lerp factor — lower = more lag (luxurious smoothness), higher = snappier
    const LERP = 0.12;

    function updateClipPath() {
      if (!isHovered) return;

      // Smooth interpolation
      currentX += (mouseX - currentX) * LERP;
      currentY += (mouseY - currentY) * LERP;

      colorImg.style.clipPath = `circle(${RADIUS}px at ${currentX}px ${currentY}px)`;
      rafId = requestAnimationFrame(updateClipPath);
    }

    wrap.addEventListener('mouseenter', () => {
      isHovered = true;
      wrap.classList.add('portrait-is-hovered');
      profile.classList.add('portrait-active');

      // GSAP zoom + lift on base image
      gsap.to(baseImg, {
        scale: 1.05,
        duration: 0.8,
        ease: 'power2.out'
      });
      gsap.to(colorImg, {
        scale: 1.05,
        duration: 0.8,
        ease: 'power2.out'
      });

      // Expand clip-path from 0 to RADIUS on enter
      currentX = mouseX;
      currentY = mouseY;
      colorImg.style.clipPath = `circle(0px at ${mouseX}px ${mouseY}px)`;
      gsap.to({ r: 0 }, {
        r: RADIUS,
        duration: 0.4,
        ease: 'power3.out',
        onUpdate: function () {
          colorImg.style.clipPath = `circle(${this.targets()[0].r}px at ${currentX}px ${currentY}px)`;
        }
      });

      // Start rAF loop for cursor following
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateClipPath);
    });

    wrap.addEventListener('mousemove', e => {
      const rect = wrap.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    });

    wrap.addEventListener('mouseleave', () => {
      isHovered = false;
      cancelAnimationFrame(rafId);
      wrap.classList.remove('portrait-is-hovered');
      profile.classList.remove('portrait-active');

      // Collapse the circle smoothly
      const collapseObj = { r: RADIUS };
      gsap.to(collapseObj, {
        r: 0,
        duration: 0.5,
        ease: 'power3.in',
        onUpdate: function () {
          colorImg.style.clipPath = `circle(${collapseObj.r}px at ${currentX}px ${currentY}px)`;
        },
        onComplete: () => {
          colorImg.style.clipPath = 'circle(0px at 50% 50%)';
        }
      });

      // Zoom out
      gsap.to([baseImg, colorImg], {
        scale: 1,
        duration: 0.6,
        ease: 'power2.inOut'
      });
    });
  });
})();



let termInterval1, termInterval2;
let termSpeed1 = 3000;
let termSpeed2 = 4000;

function startTerminals(multiplier = 1) {
  clearInterval(termInterval1);
  clearInterval(termInterval2);
  termInterval1 = setInterval(() => { pushTerminalMessage('terminal-01'); }, termSpeed1 * multiplier);
  termInterval2 = setInterval(() => { pushTerminalMessage('terminal-02'); }, termSpeed2 * multiplier);
}
startTerminals();

// Speed up on hover
document.querySelectorAll('.ide-card').forEach(card => {
  card.addEventListener('mouseenter', () => startTerminals(0.2));
  card.addEventListener('mouseleave', () => startTerminals(1));
});

// Random Glitch Trigger
setInterval(() => {
  document.querySelectorAll('.ide-card').forEach(card => {
    if (Math.random() > 0.7) {
      card.classList.add('glitch-active');
      setTimeout(() => card.classList.remove('glitch-active'), 200);
    }
  });
}, 3000);

let globalParallaxX = 0;
let globalParallaxY = 0;

requestAnimationFrame(centralRenderLoop);

// ======================================================
// ARCHIVE 3D TILT & PARALLAX INTERACTIONS
// ======================================================

// 1. 3D Hover Tilt Physics
document.querySelectorAll('.archive-card').forEach(card => {
  const maxTilt = 10; // degrees

  card.addEventListener('mousemove', (e) => {
    if (isTouch) return; // Disable on touch devices

    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left; // x position within the element
    const y = e.clientY - rect.top;  // y position within the element

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -maxTilt;
    const rotateY = ((x - centerX) / centerX) * maxTilt;

    gsap.to(card, {
      rotationX: rotateX,
      rotationY: rotateY,
      duration: 0.5,
      ease: 'power2.out',
      transformPerspective: 1000,
      transformOrigin: 'center center'
    });
  });

  card.addEventListener('mouseleave', () => {
    gsap.to(card, {
      rotationX: 0,
      rotationY: 0,
      duration: 0.8,
      ease: 'power3.out'
    });
  });
});

// 2. Scroll Parallax Depth
document.querySelectorAll('.archive-card').forEach(card => {
  const speed = parseFloat(card.getAttribute('data-speed')) || 1;

  // Calculate offset based on speed. 1 = standard.
  // 0.9 = slower (moves up slower, relative parallax moves down)
  // 1.15 = faster (moves up faster, relative parallax moves up)

  // The simplest way is to tween y based on scroll
  gsap.fromTo(card,
    { y: () => window.innerHeight * (speed - 1) * 0.5 },
    {
      y: () => window.innerHeight * -(speed - 1) * 0.5,
      ease: 'none',
      scrollTrigger: {
        trigger: '.brutalist-grid',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true
      }
    }
  );
});

// ======================================================
// FUTURISTIC "DATA SYNC" & CONTACT REFINEMENT
// ======================================================

// Mouse tilting global tracking
let contactMouse = { x: 0, y: 0 };
let contactTilt = { x: 0, y: 0 };

function contactTiltUpdate() {
  const leftPanel = document.querySelector('.contact-left-panel');
  if (!leftPanel) return;
  
  // Lerp tilting values smoothly
  contactTilt.x = lerp(contactTilt.x, contactMouse.x, 0.08);
  contactTilt.y = lerp(contactTilt.y, contactMouse.y, 0.08);
  
  leftPanel.style.transform = `perspective(1000px) rotateX(${contactTilt.y * -6}deg) rotateY(${contactTilt.x * 6}deg) translate3d(0,0,0)`;
}

(function initContactSection() {
  const contactSection = document.getElementById('contact');
  if (!contactSection) return;

  // Track mouse coordinates on contact section hover for tilting
  if (!isTouch) {
    contactSection.addEventListener('mousemove', (e) => {
      const rect = contactSection.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 to 0.5
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      contactMouse.x = x;
      contactMouse.y = y;
    });

    contactSection.addEventListener('mouseleave', () => {
      contactMouse.x = 0;
      contactMouse.y = 0;
    });
  }

  // 1. Color Bleeding ScrollTrigger (Deep Obsidian Black #050505)
  ScrollTrigger.create({
    trigger: contactSection,
    start: 'top 80%',
    end: 'top 30%',
    scrub: true,
    onEnter: () => {
      gsap.to('body', { backgroundColor: '#050505', color: '#f5f5f5', duration: 0.8 });
      // Transition horizontal progress bar to match Bone White
      gsap.to('.progressBar', { color: '#f5f5f5', borderColor: '#f5f5f5', duration: 0.8 });
    },
    onLeaveBack: () => {
      gsap.to('body', { backgroundColor: '', color: '', duration: 0.8 }); // Reset to sand variables
      gsap.to('.progressBar', { color: '', borderColor: '', duration: 0.8 });
    }
  });

  // 2. Cinematic Blur-to-Sharp soft-mist ScrollTrigger Reveal
  const connectionHeadline = contactSection.querySelector('.connection-headline');
  const connectionForm = document.getElementById('connectionForm');
  if (connectionHeadline && connectionForm) {
    const revealTl = gsap.timeline({
      scrollTrigger: {
        trigger: contactSection,
        start: 'top 60%',
        toggleActions: 'play none none none'
      }
    });

    revealTl.fromTo(connectionHeadline,
      { filter: 'blur(15px)', opacity: 0, y: 30 },
      { filter: 'blur(0px)', opacity: 1, y: 0, duration: 1.5, ease: 'power3.out' }
    )
    .fromTo(connectionForm.querySelectorAll('.form-group'),
      { filter: 'blur(10px)', opacity: 0, y: 20 },
      { filter: 'blur(0px)', opacity: 1, y: 0, duration: 1.0, stagger: 0.15, ease: 'power2.out' },
      '-=1.0'
    )
    .fromTo(connectionForm.querySelector('.btn-wrap'),
      { filter: 'blur(10px)', opacity: 0, y: 15 },
      { filter: 'blur(0px)', opacity: 1, y: 0, duration: 1.0, ease: 'power2.out' },
      '-=0.6'
    );
  }

  // 3. Three.js 3D Robot Core (Massive OASIS_SENTINEL Torso & Pulsing Chest Core)
  const container = document.getElementById('contactRobotCanvas');
  let robotScene, robotCamera, robotRenderer, sentinelHead, hexRing, mouseSpotlight;
  let cyanParticles, orangeParticles;
  let activeRotationSpeed = 0.015;
  let activePulseMultiplier = 1.0;
  let isTyping = false;
  let typingTimer = null;
  let isGlitching = false;
  
  // Materials and core components
  let primaryArmorMat, mechanicsMat, eyeMat, hexMat, coreMat;
  let chestCore, chestLight, torsoGroup;
  
  if (container && typeof THREE !== 'undefined') {
    const w = container.clientWidth || 300;
    const h = container.clientHeight || 200;
    
    // Core Scene
    robotScene = new THREE.Scene();
    
    // Camera (Pushed back to Z = 6.5 for premium breathing room)
    robotCamera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    robotCamera.position.set(0, -0.2, 6.5);
    
    // Renderer
    robotRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    robotRenderer.setSize(w, h);
    robotRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(robotRenderer.domElement);
    
    // Procedural Environment Map Generation using PMREMGenerator for high-fidelity reflections
    const pmremGenerator = new THREE.PMREMGenerator(robotRenderer);
    pmremGenerator.compileEquirectangularShader();
    
    // Create a virtual glowing studio room scene
    const envScene = new THREE.Scene();
    
    // Add warm golden, sage green, and cyber cyan reflector panels inside the virtual room
    const panel1Geo = new THREE.BoxGeometry(4, 8, 0.5);
    const panel1Mat = new THREE.MeshBasicMaterial({ color: 0x4b5320, side: THREE.DoubleSide }); // Sage Panel
    const panel1 = new THREE.Mesh(panel1Geo, panel1Mat);
    panel1.position.set(5, 2, 5);
    panel1.rotation.y = -Math.PI / 4;
    envScene.add(panel1);
    
    const panel2Geo = new THREE.BoxGeometry(4, 8, 0.5);
    const panel2Mat = new THREE.MeshBasicMaterial({ color: 0xffb900, side: THREE.DoubleSide }); // Gold Panel
    const panel2 = new THREE.Mesh(panel2Geo, panel2Mat);
    panel2.position.set(-5, 2, 5);
    panel2.rotation.y = Math.PI / 4;
    envScene.add(panel2);
    
    const panel3Geo = new THREE.BoxGeometry(6, 6, 0.5);
    const panel3Mat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide }); // Cyan Panel
    const panel3 = new THREE.Mesh(panel3Geo, panel3Mat);
    panel3.position.set(0, 6, -5);
    envScene.add(panel3);
    
    // Convert to Environment texture map and assign
    const envRenderTarget = pmremGenerator.fromScene(envScene);
    robotScene.environment = envRenderTarget.texture;
    
    // Lights Setup (to render physical clearcoats and volumetric chest glows)
    const ambientLight = new THREE.AmbientLight(0x0a0c10, 1.2);
    robotScene.add(ambientLight);
    
    const spotLight = new THREE.SpotLight(0xffffff, 2.2);
    spotLight.position.set(2, 6, 6);
    spotLight.angle = Math.PI / 4;
    spotLight.penumbra = 0.6;
    spotLight.castShadow = true;
    robotScene.add(spotLight);
    
    // Real-time Mouse Spotlight PointLight (color: 0xffffff Crisp Cold White, intensity: 3.5, distance: 12.0)
    mouseSpotlight = new THREE.PointLight(0xffffff, 3.5, 12);
    mouseSpotlight.position.set(0, 0, 4);
    robotScene.add(mouseSpotlight);
    
    // Chest Core PointLight that projects deep cyan heartbeat glow onto titanium armor plates
    chestLight = new THREE.PointLight(0x00F0FF, 2.5, 8);
    chestLight.position.set(0, -1.2, 0.95);
    chestLight.castShadow = true;
    robotScene.add(chestLight);

    // Dedicated Rim PointLight right behind the neck area to create an Electric Cyan silhouette outline
    const neckRimLight = new THREE.PointLight(0x00F0FF, 3.5, 6);
    neckRimLight.position.set(0, -0.6, -1.3);
    neckRimLight.castShadow = true;
    robotScene.add(neckRimLight);

    // Sentinel Main Joint Group (Head turns and pivots)
    sentinelHead = new THREE.Group();
    robotScene.add(sentinelHead);
    
    // High-Fidelity PBR Materials & Cold Titanium Chrome Colors
    primaryArmorMat = new THREE.MeshPhysicalMaterial({
      color: 0xC0C0C0,          // Titanium Silver / Polished Chrome
      metalness: 1.0,           // Sharp precision metal
      roughness: 0.1,           // Polished to catch spotlights
      clearcoat: 1.0,           // Luxury clearcoat finish
      clearcoatRoughness: 0.05,
      flatShading: true
    });
    
    mechanicsMat = new THREE.MeshPhysicalMaterial({
      color: 0x8c6239,          // Exposed Brushed Bronze/Copper (palm trunk)
      metalness: 1.0,           // Maximum metallic glint
      roughness: 0.1,           // Highly polished to catch heart-glow
      clearcoat: 0.4,
      clearcoatRoughness: 0.15
    });
    
    eyeMat = new THREE.MeshStandardMaterial({
      color: 0x00F0FF,          // Synchronized Electric Cyan
      emissive: 0x00F0FF,
      emissiveIntensity: 3.5    // Intense default glow
    });

    coreMat = new THREE.MeshStandardMaterial({
      color: 0x00F0FF,          // Glowing Electric Cyan
      emissive: 0x00F0FF,
      emissiveIntensity: 3.0    // Intense default glow
    });

    // --- Build Stylized Mecha Sentinel Head (Raised for perfect 1.0 Neck Gap) ---
    
    // 1. Skull core base (Matte Olive) - Raised to Y = 0.6
    const skullGeo = new THREE.BoxGeometry(1.1, 1.3, 1.1);
    const skullMesh = new THREE.Mesh(skullGeo, primaryArmorMat);
    skullMesh.position.set(0, 0.6, 0);
    sentinelHead.add(skullMesh);
    
    // 2. Forehead armor plate overlay (Matte Olive) - Raised
    const plateGeo = new THREE.BoxGeometry(1.2, 0.45, 0.4);
    const plateMesh = new THREE.Mesh(plateGeo, primaryArmorMat);
    plateMesh.position.set(0, 1.0, 0.45);
    sentinelHead.add(plateMesh);
    
    // 3. Cyber Jaw / Chin (Brushed Bronze) - Raised
    const jawGeo = new THREE.ConeGeometry(0.45, 0.8, 4);
    const jawMesh = new THREE.Mesh(jawGeo, mechanicsMat);
    jawMesh.rotation.x = Math.PI;
    jawMesh.rotation.y = Math.PI / 4;
    jawMesh.position.set(0, -0.15, 0.2);
    jawMesh.scale.set(1, 1, 0.7);
    sentinelHead.add(jawMesh);
    
    // 4. Slit Eyes (Desert Gold) - Raised
    const eyeGeo = new THREE.SphereGeometry(0.08, 12, 12);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.28, 0.7, 0.56);
    leftEye.scale.set(1.4, 0.6, 1.0);
    sentinelHead.add(leftEye);
    
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.28;
    sentinelHead.add(rightEye);
    
    // 5. Antennas & Ears (Brushed Bronze) - Raised
    const leftEarGeo = new THREE.CylinderGeometry(0.1, 0.15, 0.3, 8);
    const leftEar = new THREE.Mesh(leftEarGeo, mechanicsMat);
    leftEar.rotation.z = Math.PI / 2;
    leftEar.position.set(-0.6, 0.7, 0);
    sentinelHead.add(leftEar);
    
    const leftAntennaGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.8, 4);
    const leftAntenna = new THREE.Mesh(leftAntennaGeo, mechanicsMat);
    leftAntenna.position.set(-0.65, 1.2, 0);
    leftAntenna.rotation.z = -0.15;
    sentinelHead.add(leftAntenna);
    
    const rightEar = leftEar.clone();
    rightEar.position.x = 0.6;
    rightEar.rotation.z = -Math.PI / 2;
    sentinelHead.add(rightEar);
    
    const rightAntenna = leftAntenna.clone();
    rightAntenna.position.x = 0.65;
    rightAntenna.rotation.z = 0.15;
    sentinelHead.add(rightAntenna);

    // 6. Skull Socket Pivot Ball Joint (moves/tilts with head)
    const ballJointGeo = new THREE.SphereGeometry(0.35, 16, 16);
    const ballJointMat = new THREE.MeshPhysicalMaterial({
      color: 0x222222,
      metalness: 0.9,
      roughness: 0.15
    });
    const ballJoint = new THREE.Mesh(ballJointGeo, ballJointMat);
    ballJoint.position.set(0, -0.3, 0);
    sentinelHead.add(ballJoint);

    // 7. Wide Mechanical Shoulders / Torso Base (Brushed Bronze)
    torsoGroup = new THREE.Group();
    robotScene.add(torsoGroup); // Keep Torso stable while Head tilts elastically

    const shouldersGeo = new THREE.BoxGeometry(3.0, 0.5, 1.3);
    const shouldersMesh = new THREE.Mesh(shouldersGeo, mechanicsMat);
    shouldersMesh.position.set(0, -1.5, -0.2);
    torsoGroup.add(shouldersMesh);

    // 8. Cybernetic Chest Armor Plate (Matte Olive Green)
    const chestPlateGeo = new THREE.BoxGeometry(2.0, 0.8, 1.1);
    const chestPlateMesh = new THREE.Mesh(chestPlateGeo, primaryArmorMat);
    chestPlateMesh.position.set(0, -1.2, 0.1);
    torsoGroup.add(chestPlateMesh);

    // Collar bones / Neck frame trims (Brushed Bronze)
    const leftCollarGeo = new THREE.BoxGeometry(0.9, 0.15, 0.4);
    const leftCollar = new THREE.Mesh(leftCollarGeo, mechanicsMat);
    leftCollar.position.set(-0.7, -0.95, 0.4);
    leftCollar.rotation.z = -0.1;
    torsoGroup.add(leftCollar);

    const rightCollar = leftCollar.clone();
    rightCollar.position.x = 0.7;
    rightCollar.rotation.z = 0.1;
    torsoGroup.add(rightCollar);

    // 9. Mechanical Neck Joint Assembly (Fixed to torso, head pivots on top)
    
    // Central Spine (Thick vertical bronze core cylinder)
    const spineGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.8, 12);
    const spineMesh = new THREE.Mesh(spineGeo, mechanicsMat);
    spineMesh.position.set(0, -0.75, 0);
    torsoGroup.add(spineMesh);
    
    // Four Hydraulic Pistons (surrounding spine, angled slightly inwards)
    const pistonGroup = new THREE.Group();
    pistonGroup.position.set(0, -0.75, 0);
    torsoGroup.add(pistonGroup);
    
    const pistonRodGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8);
    const pistonBaseGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.45, 8);
    
    function createPiston(px, pz, rotX, rotZ) {
      const pCol = new THREE.Group();
      pCol.position.set(px, 0, pz);
      pCol.rotation.x = rotX;
      pCol.rotation.z = rotZ;
      
      // Bottom outer sleeve
      const baseMesh = new THREE.Mesh(pistonBaseGeo, mechanicsMat);
      baseMesh.position.y = -0.15;
      pCol.add(baseMesh);
      
      // Top inner shaft
      const shaftMesh = new THREE.Mesh(pistonRodGeo, mechanicsMat);
      shaftMesh.position.y = 0.15;
      pCol.add(shaftMesh);
      
      pistonGroup.add(pCol);
    }
    
    // Instantiate 4 angled pistons to frame the center gap
    createPiston(-0.35, 0.2, 0.15, 0.18);   // Front Left
    createPiston(0.35, 0.2, 0.15, -0.18);   // Front Right
    createPiston(-0.3, -0.3, -0.15, 0.15);  // Back Left
    createPiston(0.3, -0.3, -0.15, -0.15);  // Back Right

    // 9. Debossed DZ PALM Chest Emblem (With warm orange glowing background plate)
    const debossGroup = new THREE.Group();
    debossGroup.position.set(0, -1.2, 0.58); // Project on front of chest
    torsoGroup.add(debossGroup);
    
    // Inset glowing background panel (Warm Orange)
    const glowBackGeo = new THREE.BoxGeometry(0.7, 0.5, 0.05);
    const glowBackMesh = new THREE.Mesh(glowBackGeo, coreMat);
    debossGroup.add(glowBackMesh);
    
    // Outer dark frame border (Brushed Bronze)
    const borderGeo = new THREE.BoxGeometry(0.76, 0.56, 0.04);
    const borderWireMat = new THREE.MeshBasicMaterial({ color: 0x8c6239, wireframe: true });
    const borderMesh = new THREE.Mesh(borderGeo, borderWireMat);
    borderMesh.position.z = 0.01;
    debossGroup.add(borderMesh);
    
    // Inset debossed logo palm stem cutout overlays (Sage Green bars)
    const trunkBarGeo = new THREE.BoxGeometry(0.08, 0.42, 0.06);
    const trunkBar = new THREE.Mesh(trunkBarGeo, primaryArmorMat);
    trunkBar.position.z = 0.025;
    debossGroup.add(trunkBar);
    
    const branchLeftGeo = new THREE.BoxGeometry(0.24, 0.06, 0.06);
    const branchLeft = new THREE.Mesh(branchLeftGeo, primaryArmorMat);
    branchLeft.position.set(-0.16, 0.08, 0.025);
    branchLeft.rotation.z = 0.3;
    debossGroup.add(branchLeft);
    
    const branchRight = branchLeft.clone();
    branchRight.position.set(0.16, 0.08, 0.025);
    branchRight.rotation.z = -0.3;
    debossGroup.add(branchRight);

    const branchLeft2 = branchLeft.clone();
    branchLeft2.position.set(-0.14, -0.08, 0.025);
    debossGroup.add(branchLeft2);

    const branchRight2 = branchRight.clone();
    branchRight2.position.set(0.14, -0.08, 0.025);
    debossGroup.add(branchRight2);

    // 10. Outer Rotating mecha gear surrounding the debossed emblem
    chestCore = new THREE.Group();
    chestCore.position.set(0, -1.2, 0.7);
    torsoGroup.add(chestCore);

    const coreGearGeo = new THREE.RingGeometry(0.48, 0.58, 6);
    const coreGearMat = new THREE.MeshBasicMaterial({
      color: 0x8c6239,
      transparent: true,
      opacity: 0.4,
      wireframe: true
    });
    const coreGearMesh = new THREE.Mesh(coreGearGeo, coreGearMat);
    chestCore.add(coreGearMesh);
    
    // Outer rotating hexagonal coordinate overlay ring
    hexMat = new THREE.MeshBasicMaterial({
      color: 0xffb900,
      transparent: true,
      opacity: 0.15,
      wireframe: true
    });
    const hexGeo = new THREE.RingGeometry(2.5, 2.55, 6);
    hexRing = new THREE.Mesh(hexGeo, hexMat);
    hexRing.rotation.x = Math.PI / 2.5; // Orbit tilt
    robotScene.add(hexRing);
    
    // --- Drifting Fine Golden Sand Particles suspended in a sunbeam ---
    const pCount = 85;
    
    // 1. Primary Gold Sand particles (#FFDF00)
    const cyanGeo = new THREE.BufferGeometry();
    const cyanPositions = new Float32Array(pCount * 3);
    const cyanVelocities = [];
    
    for (let i = 0; i < pCount; i++) {
      cyanPositions[i * 3] = (Math.random() - 0.5) * 6;
      cyanPositions[i * 3 + 1] = (Math.random() - 0.5) * 5;
      cyanPositions[i * 3 + 2] = (Math.random() - 0.5) * 5;
      
      cyanVelocities.push({
        x: -0.004 - Math.random() * 0.006,
        y: -0.001 - Math.random() * 0.004,
        jitterSpeed: 0.02 + Math.random() * 0.02,
        jitterAmp: 0.002 + Math.random() * 0.003
      });
    }
    cyanGeo.setAttribute('position', new THREE.BufferAttribute(cyanPositions, 3));
    const cyanMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.02,
      transparent: true,
      opacity: 0.3
    });
    cyanParticles = new THREE.Points(cyanGeo, cyanMat);
    robotScene.add(cyanParticles);
    
    // 2. Secondary Cold Ice Crystal / Data particles (#80f5ff)
    const orangeGeo = new THREE.BufferGeometry();
    const orangePositions = new Float32Array(pCount * 3);
    const orangeVelocities = [];
    
    for (let i = 0; i < pCount; i++) {
      orangePositions[i * 3] = (Math.random() - 0.5) * 6;
      orangePositions[i * 3 + 1] = (Math.random() - 0.5) * 5;
      orangePositions[i * 3 + 2] = (Math.random() - 0.5) * 5;
      
      orangeVelocities.push({
        x: -0.005 - Math.random() * 0.008,
        y: -0.002 - Math.random() * 0.005,
        jitterSpeed: 0.03 + Math.random() * 0.02,
        jitterAmp: 0.003 + Math.random() * 0.004
      });
    }
    orangeGeo.setAttribute('position', new THREE.BufferAttribute(orangePositions, 3));
    const orangeMat = new THREE.PointsMaterial({
      color: 0x80f5ff,
      size: 0.015,
      transparent: true,
      opacity: 0.3
    });
    orangeParticles = new THREE.Points(orangeGeo, orangeMat);
    robotScene.add(orangeParticles);

    // Start particle draw bounds based on sync meter percentage
    cyanGeo.setDrawRange(0, 10);
    orangeGeo.setDrawRange(0, 10);
    
    // Holographic periodic interference glitch simulation timer
    setInterval(() => {
      isGlitching = true;
      setTimeout(() => {
        isGlitching = false;
        if (primaryArmorMat) primaryArmorMat.wireframe = false;
        if (mechanicsMat) mechanicsMat.wireframe = false;
        if (sentinelHead) {
          sentinelHead.scale.set(1, 1, 1);
          sentinelHead.position.set(0, 0, 0);
        }
      }, 120);
    }, 5000);
    
    // Submit Particle dissolution array
    const explosionGeo = new THREE.BufferGeometry();
    const explPositions = new Float32Array(150 * 3);
    const explVelocities = [];
    for (let i = 0; i < 150; i++) {
      explPositions[i * 3] = 0;
      explPositions[i * 3 + 1] = -1.2;
      explPositions[i * 3 + 2] = 0.5;
      explVelocities.push({
        x: (Math.random() - 0.5) * 0.2,
        y: (Math.random() - 0.5) * 0.2,
        z: (Math.random() - 0.5) * 0.2
      });
    }
    explosionGeo.setAttribute('position', new THREE.BufferAttribute(explPositions, 3));
    const explosionMat = new THREE.PointsMaterial({ color: 0x00F0FF, size: 0.06, transparent: true, opacity: 0 });
    const explosionPoints = new THREE.Points(explosionGeo, explosionMat);
    robotScene.add(explosionPoints);
    
    let isExploding = false;
    let explosionProgress = 0;
    
    // Look-At physics parameters
    let currentRotX = 0;
    let currentRotY = 0;
    
    // Core render cycle
    function tick() {
      const time = Date.now();
      
      // Real-time Mouse Spotlight PointLight follows cursor coordinates in 3D
      if (mouseSpotlight) {
        mouseSpotlight.position.x = contactMouse.x * 6.5;
        mouseSpotlight.position.y = contactMouse.y * -6.5;
      }
      
      // 1. Living Machine subtle Breathing cycle (subtle Y oscillation & scale breathing)
      const breathingCycle = Math.sin(time * 0.0018) * 0.028;
      
      if (torsoGroup && !isExploding) {
        torsoGroup.position.y = -1.2 + breathingCycle;
        // Subtle chest expansion scale
        torsoGroup.scale.set(1.0 + breathingCycle * 0.4, 1.0 + breathingCycle * 0.4, 1.0);
      }
      
      // Heartbeat pulse cycle synchronized with breathing speedups when typing
      const heartbeatScale = 1.0 + Math.sin(time * 0.0035) * 0.08 * activePulseMultiplier;
      
      if (chestCore) {
        chestCore.scale.set(heartbeatScale, heartbeatScale, heartbeatScale);
        chestCore.children[0].rotation.z -= activeRotationSpeed * 1.5; // Gear rotations
      }
      
      // Heartbeat light intensity pulsing
      if (chestLight) {
        chestLight.intensity = (2.2 + Math.sin(time * 0.0035) * 1.0) * activePulseMultiplier;
      }
      
      // 2. Mouse Look tracking with 0.05 Lerp physical drag
      if (sentinelHead && !isExploding) {
        const targetRotY = contactMouse.x * 0.9;
        const targetRotX = contactMouse.y * 0.6;
        
        currentRotX = lerp(currentRotX, targetRotX, 0.05);
        currentRotY = lerp(currentRotY, targetRotY, 0.05);
        
        sentinelHead.rotation.x = currentRotX;
        sentinelHead.rotation.y = currentRotY;
      }
      
      // Rotate shoulders/torso slightly to feel alive
      if (torsoGroup && !isExploding) {
        torsoGroup.rotation.y = lerp(torsoGroup.rotation.y, contactMouse.x * 0.12, 0.03);
      }
      
      // 3. Hexagonal orbital ring constant rotation
      if (hexRing) {
        hexRing.rotation.z += activeRotationSpeed * 0.5;
      }
      
      // 4. Fine Golden sand swirling drifting math in sunbeams (leftwards drift)
      if (cyanParticles) {
        const arr = cyanParticles.geometry.attributes.position.array;
        for (let i = 0; i < pCount; i++) {
          arr[i * 3] += cyanVelocities[i].x; // drift leftwards
          arr[i * 3 + 1] += cyanVelocities[i].y + Math.sin(time * cyanVelocities[i].jitterSpeed) * cyanVelocities[i].jitterAmp;
          
          // Sandstorm boundary wraps leftward
          if (arr[i * 3] < -3.5) {
            arr[i * 3] = 3.5;
            arr[i * 3 + 1] = (Math.random() - 0.5) * 5;
          }
          if (arr[i * 3 + 1] < -2.5) arr[i * 3 + 1] = 2.5;
        }
        cyanParticles.geometry.attributes.position.needsUpdate = true;
      }
      
      if (orangeParticles) {
        const arr = orangeParticles.geometry.attributes.position.array;
        for (let i = 0; i < pCount; i++) {
          arr[i * 3] += orangeVelocities[i].x;
          arr[i * 3 + 1] += orangeVelocities[i].y + Math.sin(time * orangeVelocities[i].jitterSpeed) * orangeVelocities[i].jitterAmp;
          
          if (arr[i * 3] < -3.5) {
            arr[i * 3] = 3.5;
            arr[i * 3 + 1] = (Math.random() - 0.5) * 5;
          }
          if (arr[i * 3 + 1] < -2.5) arr[i * 3 + 1] = 2.5;
        }
        orangeParticles.geometry.attributes.position.needsUpdate = true;
      }
      
      // 5. Active form typing high-frequency vibrations
      if (isTyping && sentinelHead && !isExploding) {
        sentinelHead.position.x = Math.sin(time * 0.075) * 0.025;
        sentinelHead.position.y = Math.cos(time * 0.075) * 0.015;
      }
      
      // 6. Periodic holographic interference glitch feeds
      if (isGlitching && sentinelHead && !isExploding) {
        sentinelHead.position.x = (Math.random() - 0.5) * 0.09;
        sentinelHead.position.y = (Math.random() - 0.5) * 0.09;
        sentinelHead.scale.set(1.0 + Math.random() * 0.05, 1.0 - Math.random() * 0.05, 1.0);
        
        if (Math.random() > 0.5) {
          primaryArmorMat.wireframe = true;
          mechanicsMat.wireframe = true;
        } else {
          primaryArmorMat.wireframe = false;
          mechanicsMat.wireframe = false;
        }
      }
      
      // 7. Core submission explosion dissolution updates
      if (isExploding) {
        explosionProgress += 0.02;
        const positionsArr = explosionPoints.geometry.attributes.position.array;
        for (let i = 0; i < 150; i++) {
          positionsArr[i * 3] += explVelocities[i].x;
          positionsArr[i * 3 + 1] += explVelocities[i].y;
          positionsArr[i * 3 + 2] += explVelocities[i].z;
        }
        explosionPoints.geometry.attributes.position.needsUpdate = true;
        explosionMat.opacity = Math.max(0, 1 - explosionProgress);
        
        if (explosionProgress >= 1) {
          isExploding = false;
          explosionMat.opacity = 0;
        }
      }
      
      robotRenderer.render(robotScene, robotCamera);
      requestAnimationFrame(tick);
    }
    
    tick();
    
    window.addEventListener('resize', () => {
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      robotCamera.aspect = nw / nh;
      robotCamera.updateProjectionMatrix();
      robotRenderer.setSize(nw, nh);
    });
    
    // Dissolution core simulation on submission trigger
    window.triggerRobotExplosion = function() {
      isExploding = true;
      explosionProgress = 0;
      explosionMat.opacity = 1.0;
      
      const positionsArr = explosionPoints.geometry.attributes.position.array;
      for (let i = 0; i < 150 * 3; i++) {
        positionsArr[i] = 0;
      }
      explosionPoints.geometry.attributes.position.needsUpdate = true;
      
      gsap.timeline()
        .to(sentinelHead.scale, { x: 1.8, y: 1.8, z: 1.8, duration: 0.15, ease: 'power2.out' })
        .to(sentinelHead.scale, { x: 0, y: 0, z: 0, duration: 0.6, ease: 'power3.inOut' })
        .to(torsoGroup.scale, { x: 0, y: 0, z: 0, duration: 0.6, ease: 'power3.inOut' }, 0);
        
      gsap.to(hexRing.scale, { x: 0, y: 0, z: 0, duration: 0.5 });
      gsap.to(cyanParticles.scale, { x: 0, y: 0, z: 0, duration: 0.5 });
      gsap.to(orangeParticles.scale, { x: 0, y: 0, z: 0, duration: 0.5 });
    };
  }

  // 4. Interactive Focus States, Selection Chips, Sync Percentage calculation, and Core gestures
  const inputs = contactSection.querySelectorAll('.form-input');
  const syncMeterFill = document.getElementById('syncMeterFill');
  const syncMeterReadout = document.getElementById('syncMeterReadout');
  const robotHudReadout = document.getElementById('robotHudReadout');

  function calculateFormSync() {
    const nameVal = document.getElementById('formName').value.trim();
    const emailVal = document.getElementById('formEmail').value.trim();
    const projectTypeVal = document.getElementById('formProjectType').value;
    const budgetVal = document.getElementById('formBudget').value;
    const messageVal = document.getElementById('formMessage').value.trim();
    
    let filledCount = 0;
    if (nameVal) filledCount++;
    if (emailVal) filledCount++;
    if (projectTypeVal) filledCount++;
    if (budgetVal) filledCount++;
    if (messageVal) filledCount++;

    const targetPercent = filledCount * 20; // 5-stage sync (0%, 20%, 40%, 60%, 80%, 100%)

    // Smooth GSAP readout percentage sync
    const currentObj = { value: parseFloat((syncMeterReadout.textContent.match(/\d+/) || [0])[0]) };
    gsap.to(currentObj, {
      value: targetPercent,
      duration: 0.6,
      ease: 'power2.out',
      onUpdate: () => {
        const rounded = Math.round(currentObj.value);
        if (syncMeterReadout) syncMeterReadout.textContent = `SYNC: ${String(rounded).padStart(2, '0')}%`;
      }
    });

    if (syncMeterFill) {
      gsap.to(syncMeterFill, {
        height: `${targetPercent}%`,
        duration: 0.6,
        ease: 'power2.out'
      });
    }

    // Scale Sahara gold particle density smoothly based on progress
    if (cyanParticles && orangeParticles) {
      const visibleCount = 10 + Math.floor(targetPercent * 0.65); // 10 to 75 particles each
      cyanParticles.geometry.setDrawRange(0, visibleCount);
      orangeParticles.geometry.setDrawRange(0, visibleCount);
      
      gsap.to(cyanParticles.material, {
        opacity: 0.3 + (targetPercent / 100) * 0.6,
        duration: 0.5
      });
      gsap.to(orangeParticles.material, {
        opacity: 0.3 + (targetPercent / 100) * 0.6,
        duration: 0.5
      });
      
      if (hexMat) {
        gsap.to(hexMat, {
          opacity: 0.15 + (targetPercent / 100) * 0.65,
          duration: 0.5
        });
      }
    }
    
    if (robotHudReadout) {
      if (targetPercent === 100) {
        robotHudReadout.textContent = '// PROTOCOL: DISPENSING_CONNECTION';
        robotHudReadout.style.color = '#ffb900';
      } else if (targetPercent > 0) {
        robotHudReadout.textContent = `// CORE_RESPONSE: SYNCING_${targetPercent}%`;
        robotHudReadout.style.color = '';
      } else {
        robotHudReadout.textContent = '// CORE_RESPONSE: STABLE';
        robotHudReadout.style.color = '';
      }
    }
  }

  // Prefill message if redirecting from standalone pricing page estimate execute
  const pendingEstimate = sessionStorage.getItem('pending_estimate');
  if (pendingEstimate) {
    const msgField = document.getElementById('formMessage');
    if (msgField) {
      msgField.value = pendingEstimate;
      msgField.closest('.form-group')?.classList.add('focused');
      sessionStorage.removeItem('pending_estimate');
      // Trigger sync percentage recalculation
      setTimeout(calculateFormSync, 100);
    }
  }

  // --- Clickable Selection Chips Listeners & Robot Nod / Chest Emissive Flare Gesture ---
  const chipGroups = contactSection.querySelectorAll('.tech-chip-group');
  chipGroups.forEach(group => {
    const hiddenInputId = group.getAttribute('data-target');
    const hiddenInput = document.getElementById(hiddenInputId);
    const chips = group.querySelectorAll('.tech-chip');
    
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        // Toggle active styles on siblings
        chips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        
        // Update form value
        if (hiddenInput) {
          hiddenInput.value = chip.getAttribute('data-value');
        }
        
        // Dynamic Sync Meter Update
        calculateFormSync();
        
        // 1. Robot Gesture: MECHANICAL NOD
        if (sentinelHead) {
          gsap.timeline()
            .to(sentinelHead.rotation, { x: 0.28, duration: 0.18, ease: 'power2.out' })
            .to(sentinelHead.rotation, { x: currentRotX, duration: 0.35, ease: 'power2.inOut' });
        }
        
        // 2. Robot Gesture: CHEST EMISSIVE FLARE
        if (chestLight) {
          gsap.killTweensOf(chestLight);
          gsap.fromTo(chestLight, { intensity: 7.5 }, { intensity: 2.5, duration: 0.8, ease: 'power1.out' });
        }
        if (coreMat) {
          gsap.killTweensOf(coreMat);
          gsap.fromTo(coreMat, { emissiveIntensity: 4.5 }, { emissiveIntensity: 1.5, duration: 0.8, ease: 'power1.out' });
        }
        
        // 3. Robot Gesture: LEAN-IN GESTURE
        if (torsoGroup && sentinelHead) {
          gsap.timeline()
            .to([torsoGroup.position, sentinelHead.position], { z: 0.8, y: -0.1, duration: 0.25, ease: 'power2.out' })
            .to([torsoGroup.position, sentinelHead.position], { z: 0, y: 0, duration: 0.5, ease: 'power2.inOut', delay: 0.2 });
        }
        
        // Trigger active sound particle speedup flare-up
        gsap.to({ pulse: activePulseMultiplier }, {
          pulse: 2.5,
          duration: 0.3,
          onUpdate: function() { activePulseMultiplier = this.targets()[0].pulse; }
        });
        
        activeRotationSpeed = 0.12;
        gsap.to({ val: 0.12 }, {
          val: 0.015,
          duration: 1.5,
          onUpdate: function() { activeRotationSpeed = this.targets()[0].val; }
        });
      });
    });
  });

  inputs.forEach(input => {
    input.addEventListener('focus', () => {
      input.closest('.form-group')?.classList.add('focused');
      
      // Animate eyes and core gear to Electric Cyan instantly on focus
      if (eyeMat) {
        gsap.to(eyeMat.color, { r: 0.0, g: 0.94, b: 1.0, duration: 0.2 }); // #00F0FF Electric Cyan flare
        gsap.to(eyeMat, { emissiveIntensity: 6.5, duration: 0.25 });
      }
      if (torsoGroup && sentinelHead) {
        gsap.to([torsoGroup.position, sentinelHead.position], { z: 0.8, y: -0.1, duration: 0.6, ease: 'power2.out' });
      }
      
      // Snappy core/eye glow and ring speed acceleration
      gsap.to({ pulse: activePulseMultiplier }, {
        pulse: 2.2,
        duration: 0.4,
        onUpdate: function() { activePulseMultiplier = this.targets()[0].pulse; }
      });
      
      activeRotationSpeed = 0.08;
      gsap.to({ val: 0.08 }, {
        val: 0.015,
        duration: 1.8,
        onUpdate: function() { activeRotationSpeed = this.targets()[0].val; }
      });
    });

    input.addEventListener('input', () => {
      calculateFormSync();
      
      // Typing active processing core indicators
      isTyping = true;
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => {
        isTyping = false;
        if (sentinelHead) {
          sentinelHead.position.set(0, 0, 0);
        }
      }, 500);
      
      // Flare core heart point light intensity on keys typing
      if (chestLight) {
        gsap.killTweensOf(chestLight);
        gsap.fromTo(chestLight, { intensity: 4.5 }, { intensity: 2.5, duration: 0.35 });
      }
      
      const group = input.closest('.form-group');
      const syncStatus = group?.querySelector('.sync-status');
      if (syncStatus) {
        syncStatus.style.color = '#00f0ff';
        syncStatus.style.opacity = '1';
        gsap.fromTo(syncStatus, { scale: 0.9 }, { scale: 1, duration: 0.2 });
      }
    });

    input.addEventListener('blur', () => {
      if (!input.value.trim()) {
        input.closest('.form-group')?.classList.remove('focused');
      }
      const group = input.closest('.form-group');
      const syncStatus = group?.querySelector('.sync-status');
      if (syncStatus) {
        syncStatus.style.color = '';
        syncStatus.style.opacity = '';
      }
      
      // Reset eyes back to standard Electric Cyan if no other input is active
      setTimeout(() => {
        const activeInput = document.activeElement;
        if (!activeInput || !activeInput.classList.contains('form-input')) {
          if (eyeMat) {
            gsap.to(eyeMat.color, { r: 0.0, g: 0.94, b: 1.0, duration: 0.35 }); // Reset to Electric Cyan
            gsap.to(eyeMat, { emissiveIntensity: 3.5, duration: 0.35 });
          }
          if (torsoGroup && sentinelHead) {
            gsap.to([torsoGroup.position, sentinelHead.position], { z: 0, y: 0, duration: 0.6, ease: 'power2.out' });
          }
          gsap.to({ pulse: activePulseMultiplier }, {
            pulse: 1.0,
            duration: 0.6,
            onUpdate: function() { activePulseMultiplier = this.targets()[0].pulse; }
          });
        }
      }, 50);
    });
  });

  // 5. Submit validation: horizontal signal burst neon line and Transmission Success layout reveal
  const form = document.getElementById('connectionForm');
  const successPanel = document.getElementById('transmissionSuccess');
  
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const submitBtn = form.querySelector('.send-btn');
      const submitLabel = form.querySelector('.send-label');
      if (!submitBtn || !submitLabel) return;

      // Disable inputs during transmission
      inputs.forEach(i => i.disabled = true);
      submitBtn.disabled = true;

      // Coordinates for Signal Burst line
      const submitRect = submitBtn.getBoundingClientRect();
      const canvasContainer = document.getElementById('contactRobotCanvas');
      const canvasRect = canvasContainer.getBoundingClientRect();
      
      // Create neon signal burst line
      const burstLine = document.createElement('div');
      burstLine.className = 'signal-burst-line';
      document.body.appendChild(burstLine);
      
      // Position at submit button
      gsap.set(burstLine, {
        left: submitRect.left + submitRect.width / 2,
        top: submitRect.top + submitRect.height / 2,
        width: 0,
        opacity: 1
      });
      
      const burstTl = gsap.timeline();
      
      burstTl
        .to(submitLabel, { opacity: 0, y: -10, duration: 0.15 })
        .call(() => {
          submitLabel.textContent = 'TRANSMITTING...';
        })
        .to(submitLabel, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' })
        // Neon burst shoots towards robot core
        .to(burstLine, {
          left: canvasRect.left + canvasRect.width / 2,
          top: canvasRect.top + canvasRect.height / 2,
          width: 250,
          opacity: 1,
          duration: 0.45,
          ease: 'power2.in'
        })
        .to(burstLine, {
          width: 0,
          opacity: 0,
          duration: 0.2,
          onComplete: () => {
            burstLine.remove();
            // Core explosion particles trigger
            if (window.triggerRobotExplosion) window.triggerRobotExplosion();
          }
        })
        // Smooth form collapse and success layout reveal
        .to(form, { filter: 'blur(15px)', opacity: 0, duration: 0.6, ease: 'power2.inOut' })
        .call(() => {
          form.style.display = 'none';
          if (successPanel) {
            successPanel.style.display = 'flex';
            gsap.fromTo(successPanel,
              { filter: 'blur(15px)', opacity: 0, y: 30 },
              { filter: 'blur(0px)', opacity: 1, y: 0, duration: 1.0, ease: 'power3.out' }
            );
          }
        });
    });
  }

  // 6. Custom cursor expansion and color adjustments on network link hovers
  const socialLinks = contactSection.querySelectorAll('.social-tag');
  const cursorDot = document.getElementById('cursorDot');
  const cursorGlow = document.getElementById('cursorGlow');

  socialLinks.forEach(link => {
    link.addEventListener('mouseenter', () => {
      if (cursorDot) {
        cursorDot.classList.add('hover-active');
        gsap.to(cursorDot, { scale: 1.6, backgroundColor: '#ff4500', duration: 0.3 });
      }
      if (cursorGlow) cursorGlow.classList.add('hover-active');
    });

    link.addEventListener('mouseleave', () => {
      if (cursorDot) {
        cursorDot.classList.remove('hover-active');
        gsap.to(cursorDot, { scale: 1, backgroundColor: '', duration: 0.3 });
      }
      if (cursorGlow) cursorGlow.classList.remove('hover-active');
    });
  });

  // Teaser Pricing Chip dollar burst hover particles
  const previewChips = document.querySelectorAll('.pricing-preview-chip');
  previewChips.forEach(chip => {
    chip.addEventListener('mouseenter', (e) => {
      if (typeof gsap === 'undefined') return;
      const numParticles = 4;
      for (let i = 0; i < numParticles; i++) {
        const particle = document.createElement('span');
        particle.className = 'dollar-particle';
        particle.textContent = '$';
        document.body.appendChild(particle);

        const px = e.pageX;
        const py = e.pageY;
        
        gsap.set(particle, {
          left: px,
          top: py,
          scale: 0.5,
          opacity: 1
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
          onComplete: () => particle.remove()
        });
      }
    });
  });

  // Teaser Ambient Green Matrix Dollar Rain Effect (FIX 2)
  const teaserCanvas = document.getElementById('teaserMatrixCanvas');
  if (teaserCanvas) {
    const ctx = teaserCanvas.getContext('2d');
    let width = teaserCanvas.width = teaserCanvas.offsetWidth;
    let height = teaserCanvas.height = teaserCanvas.offsetHeight;
    
    window.addEventListener('resize', () => {
      width = teaserCanvas.width = teaserCanvas.offsetWidth;
      height = teaserCanvas.height = teaserCanvas.offsetHeight;
    });

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 640;
    const numGlyphs = isMobile ? 8 : 18;
    const glyphs = [];

    for (let i = 0; i < numGlyphs; i++) {
      glyphs.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vy: 0.25 + Math.random() * 0.45,
        fontSize: Math.floor(12 + Math.random() * 9),
        opacity: 0.04 + Math.random() * 0.08
      });
    }

    let isVisible = true;
    let animationFrameId = null;

    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          isVisible = entry.isIntersecting;
          if (isVisible) {
            if (!animationFrameId && !prefersReducedMotion) {
              draw();
            }
          } else {
            if (animationFrameId) {
              cancelAnimationFrame(animationFrameId);
              animationFrameId = null;
            }
          }
        });
      }, { threshold: 0.05 });
      observer.observe(teaserCanvas);
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      
      glyphs.forEach(g => {
        const flicker = (Math.random() > 0.98) ? (0.02 + Math.random() * 0.04) : 0;
        const currentOpacity = Math.max(0.01, isVisible ? (g.opacity - flicker) : ((g.opacity - flicker) * 0.5));
        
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
    }

    if (prefersReducedMotion) {
      draw();
    } else if (isVisible) {
      draw();
    }
  }

})();

// =============================================================================
// CLIENT PORTAL LOGIN CONTROLLER
// =============================================================================
(function() {
  document.addEventListener('DOMContentLoaded', () => {
    const portalBtn = document.getElementById('clientPortalBtn');
    const portalModal = document.getElementById('clientPortalModal');
    const closeBtn = document.getElementById('closePortalModal');
    const authForm = document.getElementById('portalAuthForm');
    const codeInput = document.getElementById('portalAccessCode');
    const terminalMsg = document.getElementById('portalTerminalMsg');
    const submitBtn = document.getElementById('portalSubmitBtn');

    if (!portalModal) return;

    // --- Show / Hide Modal ---
    const showModal = () => {
      portalModal.classList.add('active');
      document.body.style.overflow = 'hidden'; // Prevent scrolling
      if (codeInput) {
        setTimeout(() => codeInput.focus(), 150);
      }
    };

    const hideModal = () => {
      portalModal.classList.remove('active');
      document.body.style.overflow = ''; // Restore scrolling
      if (authForm) authForm.reset();
      if (terminalMsg) {
        terminalMsg.innerText = '';
        terminalMsg.style.color = '';
      }
    };

    if (portalBtn) {
      portalBtn.addEventListener('click', (e) => {
        e.preventDefault();
        showModal();
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', hideModal);
    }

    // Close on clicking outside the card
    portalModal.addEventListener('click', (e) => {
      if (e.target === portalModal) {
        hideModal();
      }
    });

    // --- Input Auto-Formatting (XXXX-XXXX) ---
    if (codeInput) {
      codeInput.addEventListener('input', (e) => {
        let val = e.target.value.toUpperCase();
        
        // Strip any characters that aren't alphanumeric
        val = val.replace(/[^A-Z0-9]/g, '');
        
        // Insert hyphen if longer than 4 chars
        if (val.length > 4) {
          val = val.substring(0, 4) + '-' + val.substring(4, 8);
        }
        
        e.target.value = val;
      });
    }

    // --- Form Submit Trigger & API Verification ---
    let dotInterval;
    const startLoading = () => {
      submitBtn.disabled = true;
      if (terminalMsg) {
        terminalMsg.style.color = 'rgba(255, 255, 255, 0.6)';
        terminalMsg.innerText = '> VERIFYING';
        let dots = 0;
        dotInterval = setInterval(() => {
          dots = (dots + 1) % 4;
          terminalMsg.innerText = '> VERIFYING' + '.'.repeat(dots);
        }, 300);
      }
    };

    const stopLoading = () => {
      submitBtn.disabled = false;
      clearInterval(dotInterval);
    };

    if (authForm) {
      authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!codeInput) return;

        const code = codeInput.value;
        if (!code) return;

        // Reset display
        codeInput.classList.remove('portal-input-error');
        if (terminalMsg) terminalMsg.innerText = '';

        startLoading();

        try {
          const res = await fetch('/api/portal/auth', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ code }),
          });

          const data = await res.json();

          stopLoading();

          if (res.ok && data.success) {
            // Success State
            if (terminalMsg) {
              terminalMsg.style.color = '#28c840';
              terminalMsg.innerText = '> ACCESS_GRANTED';
            }
            
            // Redirect after a short delay to display success
            setTimeout(() => {
              window.location.href = data.redirect || '/portal';
            }, 800);
          } else {
            // Error State
            handleAuthError();
          }
        } catch (error) {
          stopLoading();
          handleAuthError();
        }
      });
    }

    const handleAuthError = () => {
      if (terminalMsg) {
        terminalMsg.style.color = '#ff5f57';
        terminalMsg.innerText = '> ERROR: ACCESS_CODE_INVALID';
      }
      if (codeInput) {
        codeInput.classList.add('portal-input-error');
        // Vibrate browser client if supported
        if (navigator.vibrate) navigator.vibrate(200);
        // Clear input to allow fresh attempt
        codeInput.value = '';
        codeInput.focus();
      }
    };

    // --- Auto-open Modal if redirect query param exists (?login=required) ---
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('login') === 'required') {
      showModal();
      // Remove query param from browser address bar without reload for clean look
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
      
      // Flash a security prompt helper
      if (terminalMsg) {
        terminalMsg.style.color = '#ffbd2e';
        terminalMsg.innerText = '> SECURE_SESSION_REQUIRED';
      }
    }
  });
})();

