// ============================================================
// STANDALONE PRICING PAGE LOGIC (pricing.js)
// ============================================================

(function initStandalonePricing() {

  // ── 1. LIVE HEADER CLOCK & NODE STATS ─────────────────────
  const liveClockEl = document.getElementById('liveNodeClock');
  function updateLiveClock() {
    if (!liveClockEl) return;
    const now = new Date();
    const utcTime = now.toUTCString().match(/\d\d:\d\d:\d\d/)[0];
    liveClockEl.textContent = `UTC ${utcTime} // NODE: DZ_PALM_PRICING // STATUS: ONLINE`;
  }
  setInterval(updateLiveClock, 1000);
  updateLiveClock();

  // ── 2. SCROLL-SYNC SUB-NAV (TABS) ──────────────────────────
  const subnavTabs = document.querySelectorAll('.subnav-tab');
  const sections = Array.from(subnavTabs).map(tab => {
    return document.getElementById(tab.getAttribute('data-target'));
  }).filter(Boolean);

  // Tab click smooth-scroll (using Lenis if available, otherwise native)
  subnavTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = tab.getAttribute('data-target');
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      const offset = 110; // offset for sticky subnav
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = targetEl.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      if (window.lenis) {
        window.lenis.scrollTo(offsetPosition, { duration: 1.0 });
      } else {
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    });
  });

  // Scroll active tab sync
  window.addEventListener('scroll', () => {
    let currentActive = '';
    const scrollPos = window.scrollY + 160; // scroll offset trigger line

    sections.forEach(sec => {
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      if (scrollPos >= top && scrollPos < top + height) {
        currentActive = sec.id;
      }
    });

    if (currentActive) {
      subnavTabs.forEach(tab => {
        if (tab.getAttribute('data-target') === currentActive) {
          tab.classList.add('tab-active');
        } else {
          tab.classList.remove('tab-active');
        }
      });
    }
  });

  // ── 3. FAQ ACCORDION LOGIC ────────────────────────────────
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const trigger = item.querySelector('.faq-trigger');
    const content = item.querySelector('.faq-content');

    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('faq-open');
      
      // Close other open FAQ items (optional accordion behavior)
      faqItems.forEach(other => {
        if (other !== item) {
          other.classList.remove('faq-open');
          other.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
          other.querySelector('.faq-content').style.maxHeight = null;
        }
      });

      if (isOpen) {
        item.classList.remove('faq-open');
        trigger.setAttribute('aria-expanded', 'false');
        content.style.maxHeight = null;
      } else {
        item.classList.add('faq-open');
        trigger.setAttribute('aria-expanded', 'true');
        content.style.maxHeight = content.scrollHeight + 'px';
      }
    });
  });

  // ── 4. CONFIGURATOR STATE & CALCULATION ───────────────────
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
    defaultPage: 'three_pages',
  };

  let selectedPage = PRICING_CONFIG.defaultPage;
  const activeAddons = new Set();
  let initialRender = true;

  const calcBase   = document.getElementById('calcBase');
  const calcPages  = document.getElementById('calcPages');
  const calcAddons = document.getElementById('calcAddons');
  const calcTotal  = document.getElementById('calcTotal');
  const calcStatus = document.getElementById('calcStatus');

  let countupTimer = null;
  function animateCountUp(el, from, to, durationMs) {
    if (countupTimer) clearInterval(countupTimer);
    const steps = 20;
    const step  = (to - from) / steps;
    const delay = durationMs / steps;
    let current = from;
    let count   = 0;
    el.classList.add('counting');
    setTimeout(() => el.classList.remove('counting'), durationMs + 50);
    countupTimer = setInterval(() => {
      current += step;
      count++;
      el.textContent = '$' + Math.round(current).toLocaleString();
      if (count >= steps) {
        clearInterval(countupTimer);
        el.textContent = '$' + to.toLocaleString();
      }
    }, delay);
  }

  function updateReadout() {
    if (!calcBase) return;

    if (calcStatus) {
      calcStatus.textContent = 'CALCULATING...';
      setTimeout(() => { if (calcStatus) calcStatus.textContent = 'READY'; }, 600);
    }

    const pageCfg   = PRICING_CONFIG.pageOptions[selectedPage];
    const base      = PRICING_CONFIG.base;
    const pageDelta = pageCfg.delta;
    const addonSum  = [...activeAddons].reduce(
      (s, k) => s + (PRICING_CONFIG.addons[k]?.delta || 0), 0
    );
    const grandTotal = base + pageDelta + addonSum;
    const prevTotal  = parseInt((calcTotal?.textContent || '0').replace(/[$,]/g, '')) || 0;

    if (calcBase)   calcBase.textContent  = '$' + base.toLocaleString();
    if (calcPages)  calcPages.textContent = pageCfg.label;
    if (calcAddons) {
      if (activeAddons.size === 0) {
        calcAddons.textContent = '[ NONE ]';
      } else {
        const labels = [...activeAddons].map(k => PRICING_CONFIG.addons[k].label);
        calcAddons.textContent = '[ ' + labels.join(', ') + ' ]';
      }
    }
    
    // Animate Est. Total number
    if (calcTotal) {
      animateCountUp(calcTotal, prevTotal, grandTotal, 400);
    }

    // Money effects: Floating delta tags + pulse icon (FIX 3)
    const delta = grandTotal - prevTotal;
    if (!initialRender && delta !== 0 && typeof gsap !== 'undefined') {
      // 1. Floating delta tag
      const floatTag = document.createElement('span');
      floatTag.style.position = 'absolute';
      floatTag.style.fontFamily = 'monospace';
      floatTag.style.fontWeight = 'bold';
      floatTag.style.fontSize = '14px';
      floatTag.style.whiteSpace = 'nowrap';
      floatTag.style.color = delta > 0 ? '#00ff66' : '#ff3333';
      floatTag.textContent = (delta > 0 ? '+$' : '-$') + Math.abs(delta);

      const deltaContainer = document.getElementById('floatingDeltaContainer');
      if (deltaContainer) {
        deltaContainer.appendChild(floatTag);
        gsap.fromTo(floatTag,
          { y: 15, opacity: 1, scale: 0.8 },
          { y: -35, opacity: 0, scale: 1.2, duration: 0.8, ease: 'power2.out', onComplete: () => floatTag.remove() }
        );
      }

      // 2. Pulse / glow total icon
      const totalIcon = document.getElementById('calcTotalIcon');
      if (totalIcon) {
        gsap.fromTo(totalIcon,
          { scale: 1.5, filter: 'drop-shadow(0 0 10px rgba(212,175,55,0.8))' },
          { scale: 1.0, filter: 'drop-shadow(0 0 0px transparent)', duration: 0.5, ease: 'back.out(2)' }
        );
      }
    }

    initialRender = false;
  }

  // Generate a message summarizing current configuration
  function generateConfigSummary() {
    // 1. Check selected tier cards
    const selectedSeoCard = document.querySelector('.tier-card.tier-selected[data-service="seo"]');
    const selectedBotCard = document.querySelector('.tier-card.tier-selected[data-service="chatbot"]');
    
    const seoTier = selectedSeoCard ? selectedSeoCard.dataset.tier.toUpperCase() : 'NONE';
    const botTier = selectedBotCard ? selectedBotCard.dataset.tier.toUpperCase() : 'NONE';

    // 2. Calculator variables
    const pageCfg   = PRICING_CONFIG.pageOptions[selectedPage];
    const addonSum  = [...activeAddons].reduce(
      (s, k) => s + (PRICING_CONFIG.addons[k]?.delta || 0), 0
    );
    const totalCalc = PRICING_CONFIG.base + pageCfg.delta + addonSum;
    const activeAddonLabels = [...activeAddons].map(k => PRICING_CONFIG.addons[k].label);

    let summary = `[ESTIMATE_REQUEST]\n`;
    summary += `-------------------------\n`;
    summary += `SEO tier: ${seoTier}\n`;
    summary += `Chatbot tier: ${botTier}\n`;
    summary += `-------------------------\n`;
    summary += `Website Page Count: ${pageCfg.label}\n`;
    summary += `Website Add-ons: ${activeAddonLabels.length ? activeAddonLabels.join(', ') : 'None'}\n`;
    summary += `Website Est. Cost: $${totalCalc.toLocaleString()}\n`;
    summary += `-------------------------\n`;
    summary += `Please confirm pricing matrix and initiate node deployment.`;
    return summary;
  }

  // Store in sessionStorage on click so homepage form can fetch it
  function handleCtaClick() {
    const summary = generateConfigSummary();
    sessionStorage.setItem('pending_estimate', summary);
  }

  const finalCta = document.getElementById('finalPricingCta');
  if (finalCta) finalCta.addEventListener('click', handleCtaClick);

  // ── 5. BIND CALCULATOR DOM EVENTS ────────────────────────
  const pricingSection = document.getElementById('pricing-matrix');
  if (pricingSection) {
    // Radio rows (Page counts)
    const radioRows = pricingSection.querySelectorAll('.calc-row--radio');
    radioRows.forEach(row => {
      const feature = row.dataset.feature;
      if (feature === PRICING_CONFIG.defaultPage) {
        row.classList.add('calc-row--active');
        const box = row.querySelector('.calc-check-box');
        if (box) box.setAttribute('aria-checked', 'true');
      }
      row.addEventListener('click', () => {
        radioRows.forEach(r => {
          r.classList.remove('calc-row--active');
          const b = r.querySelector('.calc-check-box');
          if (b) b.setAttribute('aria-checked', 'false');
        });
        row.classList.add('calc-row--active');
        const box = row.querySelector('.calc-check-box');
        if (box) box.setAttribute('aria-checked', 'true');
        selectedPage = feature;
        updateReadout();
      });
    });

    // Checkbox rows (Add-ons)
    const checkboxRows = pricingSection.querySelectorAll('.calc-row--checkbox');
    checkboxRows.forEach(row => {
      const feature = row.dataset.feature;
      row.addEventListener('click', () => {
        const isActive = row.classList.toggle('calc-row--active');
        const box = row.querySelector('.calc-check-box');
        if (box) box.setAttribute('aria-checked', String(isActive));
        if (isActive) activeAddons.add(feature);
        else activeAddons.delete(feature);
        updateReadout();
      });
    });

    // Tier Card selection
    const tierCards = pricingSection.querySelectorAll('.tier-card:not(.tier-card--locked)');
    const serviceGroups = {};
    tierCards.forEach(card => {
      const svc = card.dataset.service;
      if (!svc) return;
      if (!serviceGroups[svc]) serviceGroups[svc] = [];
      serviceGroups[svc].push(card);
    });
    tierCards.forEach(card => {
      card.addEventListener('click', () => {
        const group = serviceGroups[card.dataset.service] || [];
        group.forEach(c => c.classList.remove('tier-selected'));
        card.classList.add('tier-selected');
      });
    });
  }

  // ── 6. INITIAL CALCULATOR RENDER ──────────────────────────
  updateReadout();

  // ── 7. GSAP ENTRANCE ANIMATIONS ───────────────────────────
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    const pricingHeader = document.querySelector('.pricing-header');
    if (pricingHeader) {
      gsap.fromTo(pricingHeader,
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 1.0, ease: 'power3.out',
          scrollTrigger: { trigger: pricingHeader, start: 'top 88%', toggleActions: 'play none none none' }
        }
      );
    }
    document.querySelectorAll('.pricing-standalone-block').forEach(block => {
      gsap.fromTo(block,
        { opacity: 0, y: 50 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: block, start: 'top 88%', toggleActions: 'play none none none' }
        }
      );
    });
  }

  // ── 8. MATRIX $ DRIFT RAIN BACKGROUND ──────────────────────
  const canvas = document.getElementById('matrixRainCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let width = canvas.width = canvas.offsetWidth;
    let height = canvas.height = canvas.offsetHeight;
    
    window.addEventListener('resize', () => {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    });

    const numSymbols = 12;
    const symbols = [];
    for (let i = 0; i < numSymbols; i++) {
      symbols.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vy: 0.35 + Math.random() * 0.45, // very slow fall speed
        opacity: 0.05 + Math.random() * 0.05, // 5% to 10% opacity
        fontSize: 12 + Math.random() * 12
      });
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      symbols.forEach(sym => {
        ctx.fillStyle = `rgba(212, 175, 55, ${sym.opacity})`;
        ctx.font = `bold ${sym.fontSize}px monospace`;
        ctx.fillText('$', sym.x, sym.y);
        
        sym.y += sym.vy;
        if (sym.y > height) {
          sym.y = -20;
          sym.x = Math.random() * width;
        }
      });
      requestAnimationFrame(draw);
    }
    draw();
  }

})();
