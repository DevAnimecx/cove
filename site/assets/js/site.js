/* Cove website interactions and launch effects. No dependencies, no network calls. */
(() => {
  'use strict';

  const html = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* ------------------------------------------------------------------ *
   * Header, mobile navigation, scroll progress, back-to-top
   * ------------------------------------------------------------------ */
  const header = $('[data-header]');
  const navToggle = $('[data-nav-toggle]');
  const progressBar = $('[data-scroll-progress]');
  const toTop = $('[data-to-top]');

  function closeNav() {
    if (!header || !navToggle) return;
    header.classList.remove('nav-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation menu');
  }

  if (header && navToggle) {
    navToggle.addEventListener('click', () => {
      const open = !header.classList.contains('nav-open');
      header.classList.toggle('nav-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    });
    $$('.site-nav a', header).forEach((link) => link.addEventListener('click', closeNav));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && header.classList.contains('nav-open')) {
        closeNav();
        navToggle.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (header.classList.contains('nav-open') && !header.contains(event.target)) closeNav();
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 880) closeNav();
    });
  }

  let scrollTicking = false;
  function updateScrollUi() {
    scrollTicking = false;
    const doc = document.documentElement;
    const top = window.scrollY || doc.scrollTop || 0;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    if (header) header.classList.toggle('is-scrolled', top > 8);
    if (progressBar) progressBar.style.transform = `scaleX(${clamp(top / max, 0, 1).toFixed(4)})`;
    if (toTop) toTop.classList.toggle('is-visible', top > 760);
  }
  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(updateScrollUi);
      }
    },
    { passive: true }
  );
  updateScrollUi();

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
  }

  /* ------------------------------------------------------------------ *
   * Theme toggle
   * ------------------------------------------------------------------ */
  const themeToggle = $('[data-theme-toggle]');

  function syncThemeButton() {
    if (!themeToggle) return;
    const dark = html.getAttribute('data-theme') !== 'light';
    const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
  }
  syncThemeButton();

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      html.setAttribute('data-theme', next);
      try {
        localStorage.setItem('cove-site-theme', next);
      } catch (error) {
        /* storage can be unavailable in private windows */
      }
      syncThemeButton();
    });
  }

  /* ------------------------------------------------------------------ *
   * Copy buttons (event delegation also covers wizard-rendered commands)
   * ------------------------------------------------------------------ */
  let copyTimer = 0;
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(area);
        ok ? resolve() : reject(new Error('Copy command failed'));
      } catch (error) {
        reject(error);
      }
    });
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-copy]');
    if (!button) return;
    event.preventDefault();
    let text = button.getAttribute('data-copy') || '';
    const targetSelector = button.getAttribute('data-copy-target');
    if (targetSelector) {
      const target = $(targetSelector);
      if (target) text = target.textContent || '';
    }
    const label = $('[data-copy-label]', button) || button;
    const original = label.textContent;
    copyText(text)
      .then(() => {
        button.classList.add('is-copied');
        label.textContent = 'Copied';
        window.clearTimeout(copyTimer);
        copyTimer = window.setTimeout(() => {
          button.classList.remove('is-copied');
          label.textContent = original;
        }, 1800);
      })
      .catch(() => {
        label.textContent = 'Press Ctrl+C';
        window.setTimeout(() => {
          label.textContent = original;
        }, 2200);
      });
  });

  /* ------------------------------------------------------------------ *
   * Scroll reveal & count-up metrics
   * ------------------------------------------------------------------ */
  const revealItems = $$('[data-reveal]');
  if ('IntersectionObserver' in window && revealItems.length) {
    if (!reduceMotion.matches) html.classList.add('reveal-ready');
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );
    revealItems.forEach((item) => {
      const delay = Number(item.getAttribute('data-reveal-delay') || 0);
      if (delay > 0) item.style.setProperty('--reveal-delay', `${delay}ms`);
      revealObserver.observe(item);
    });
    // Safety net: never leave content hidden if the observer is throttled.
    window.setTimeout(() => {
      revealItems.forEach((item) => item.classList.add('is-visible'));
    }, 4000);
  }

  function initCounters() {
    const counters = $$('[data-count]');
    if (!counters.length) return;
    const run = (el) => {
      if (el.dataset.counted === '1') return;
      el.dataset.counted = '1';
      const target = Number(el.getAttribute('data-count'));
      const decimals = Number(el.getAttribute('data-decimals') || 1);
      if (!Number.isFinite(target) || reduceMotion.matches) return;
      const started = performance.now();
      const duration = 1100;
      const tick = (now) => {
        const k = clamp((now - started) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - k, 3);
        el.textContent = (target * eased).toFixed(decimals);
        if (k < 1) window.requestAnimationFrame(tick);
        else el.textContent = target.toFixed(decimals);
      };
      window.requestAnimationFrame(tick);
    };
    if (!('IntersectionObserver' in window)) return;
    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            run(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach((el) => counterObserver.observe(el));
  }
  initCounters();

  /* ------------------------------------------------------------------ *
   * Card spotlight + hero tilt (pointer devices, motion permitted)
   * ------------------------------------------------------------------ */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (finePointer.matches && !reduceMotion.matches) {
    $$('[data-spotlight]').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        card.style.setProperty('--my', `${event.clientY - rect.top}px`);
      });
    });

    const stage = $('[data-tilt]');
    if (stage) {
      const frame = $('.browser-frame', stage);
      stage.addEventListener('pointermove', (event) => {
        if (!frame) return;
        const rect = stage.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        frame.style.setProperty('--ry', `${(px * 7).toFixed(2)}deg`);
        frame.style.setProperty('--rx', `${(-py * 5).toFixed(2)}deg`);
      });
      stage.addEventListener('pointerleave', () => {
        if (!frame) return;
        frame.style.setProperty('--ry', '0deg');
        frame.style.setProperty('--rx', '0deg');
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * Horizon canvas: stars, dawn glow, opening sweep, shooting stars
   * ------------------------------------------------------------------ */
  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }
  function easeInOut(x) {
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function initHorizon(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let raf = 0;
    let visible = true;
    let started = performance.now();
    let nextShoot = 2600 + Math.random() * 2800;
    let shoot = null;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const palette = () => {
      const light = html.getAttribute('data-theme') === 'light';
      return light
        ? {
            star: '24, 48, 110',
            starMax: 0.42,
            glowA: 'rgba(61, 108, 245, 0.16)',
            glowB: 'rgba(14, 122, 112, 0.08)',
            lineA: 'rgba(36, 82, 214, 0)',
            lineB: 'rgba(36, 82, 214, 0.5)',
            lineC: 'rgba(14, 122, 112, 0.42)',
            pulse: 'rgba(36, 82, 214, 0.55)'
          }
        : {
            star: '196, 218, 255',
            starMax: 0.85,
            glowA: 'rgba(61, 108, 245, 0.32)',
            glowB: 'rgba(45, 212, 191, 0.11)',
            lineA: 'rgba(95, 228, 208, 0)',
            lineB: 'rgba(126, 162, 255, 0.62)',
            lineC: 'rgba(95, 228, 208, 0.5)',
            pulse: 'rgba(196, 218, 255, 0.9)'
          };
    };

    function seedStars() {
      const cssWidth = width / dpr;
      const cssHeight = height / dpr;
      const count = Math.min(120, Math.max(34, Math.round((cssWidth * cssHeight) / 12000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random(),
        y: Math.pow(Math.random(), 1.2) * 0.72,
        r: (0.45 + Math.random() * 1.25) * dpr * 0.85,
        a: 0.25 + Math.random() * 0.6,
        speed: 0.35 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2
      }));
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.round(rect.width * dpr));
      const nextH = Math.max(1, Math.round(rect.height * dpr));
      if (nextW !== width || nextH !== height) {
        width = nextW;
        height = nextH;
        canvas.width = width;
        canvas.height = height;
        seedStars();
      }
      draw(performance.now());
    }

    function draw(now) {
      if (!width || !height) return;
      const reduced = reduceMotion.matches;
      const t = now - started;
      const intro = reduced ? 1 : easeOutCubic(clamp(t / 1700, 0, 1));
      pointer.x += (pointer.tx - pointer.x) * 0.055;
      pointer.y += (pointer.ty - pointer.y) * 0.055;
      const px = pointer.x * 24 * dpr;
      const py = pointer.y * 12 * dpr;
      const p = palette();

      ctx.clearRect(0, 0, width, height);

      // Stars — denser and brighter toward the right, where the product stage sits.
      const starFade = p.starMax * intro;
      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        const twinkle = 0.62 + 0.38 * Math.sin(t * 0.0011 * s.speed + s.phase);
        const sideFade = s.x < 0.34 ? 0.5 : 1;
        const x = s.x * width + px * (0.35 + s.x * 0.65) + Math.sin(t * 0.00008 + s.phase) * 3 * dpr;
        const y = s.y * height + py * 0.4;
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.star}, ${(s.a * twinkle * starFade * sideFade).toFixed(3)})`;
        ctx.fill();
      }

      // Dawn glow sitting on the horizon.
      const horizonY = height * 0.8;
      const breathe = 0.88 + 0.12 * Math.sin(t * 0.00055);
      const glowX = width * 0.66 + px;
      const glow = ctx.createRadialGradient(glowX, horizonY, 0, glowX, horizonY, Math.max(width, height) * 0.64);
      glow.addColorStop(0, p.glowA);
      glow.addColorStop(0.46, p.glowB);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = breathe;
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;

      // The horizon line sweeps open on load and keeps a faint living curve.
      const spread = 0.35 + 0.65 * intro;
      const shift = Math.sin(t * 0.00035) * height * 0.006;
      const left = width * (0.5 - 0.5 * spread);
      const right = width * (0.5 + 0.5 * spread);
      const line = ctx.createLinearGradient(left, 0, right, 0);
      line.addColorStop(0, p.lineA);
      line.addColorStop(0.3, p.lineB);
      line.addColorStop(0.64, p.lineC);
      line.addColorStop(1, p.lineA);
      ctx.beginPath();
      ctx.moveTo(left, horizonY + height * 0.05);
      ctx.bezierCurveTo(width * 0.3, horizonY - height * 0.03 + shift, width * 0.7, horizonY - height * 0.03 - shift, right, horizonY + height * 0.05);
      ctx.strokeStyle = line;
      ctx.lineWidth = Math.max(1, 1.15 * dpr);
      ctx.stroke();

      if (!reduced) {
        // A pulse of light travels along the horizon once on launch, then rarely.
        const cycle = t < 2800 ? (t - 350) / 2300 : ((t - 2800) % 10000) / 2400;
        if (cycle >= 0 && cycle <= 1) {
          const u = easeInOut(cycle);
          const bx = (1 - u) * (1 - u) * (width * 0.28) + 2 * (1 - u) * u * (width * 0.52) + u * u * (width * 0.72);
          const by = (1 - u) * (1 - u) * (horizonY + height * 0.03) + 2 * (1 - u) * u * (horizonY - height * 0.02) + u * u * (horizonY + height * 0.03);
          const radius = 170 * dpr;
          const pulse = ctx.createRadialGradient(bx, by, 0, bx, by, radius);
          pulse.addColorStop(0, p.pulse);
          pulse.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = pulse;
          ctx.beginPath();
          ctx.arc(bx, by, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
        }

        // Occasional shooting star.
        if (!shoot && t > nextShoot) {
          const light = html.getAttribute('data-theme') === 'light';
          shoot = {
            x: width * (0.16 + Math.random() * 0.68),
            y: height * (0.06 + Math.random() * 0.22),
            born: t,
            dur: 850 + Math.random() * 500,
            len: (110 + Math.random() * 90) * dpr,
            angle: Math.PI * (0.13 + Math.random() * 0.09),
            alpha: light ? 0.42 : 0.82
          };
        }
        if (shoot) {
          const k = (t - shoot.born) / shoot.dur;
          if (k >= 1) {
            shoot = null;
            nextShoot = t + 6000 + Math.random() * 7000;
          } else {
            const dist = k * width * 0.2;
            const x = shoot.x + Math.cos(shoot.angle) * dist;
            const y = shoot.y + Math.sin(shoot.angle) * dist;
            const tailX = x - Math.cos(shoot.angle) * shoot.len;
            const tailY = y - Math.sin(shoot.angle) * shoot.len;
            const streak = ctx.createLinearGradient(x, y, tailX, tailY);
            const alpha = Math.sin(Math.PI * k) * shoot.alpha;
            streak.addColorStop(0, `rgba(${p.star}, ${alpha.toFixed(3)})`);
            streak.addColorStop(1, `rgba(${p.star}, 0)`);
            ctx.strokeStyle = streak;
            ctx.lineWidth = 1.6 * dpr;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(tailX, tailY);
            ctx.stroke();
          }
        }
      }
    }

    function loop(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      draw(now);
      if (!reduceMotion.matches) raf = window.requestAnimationFrame(loop);
    }

    function schedule() {
      if (!raf && visible && !document.hidden && !reduceMotion.matches) {
        raf = window.requestAnimationFrame(loop);
      }
    }

    window.addEventListener(
      'pointermove',
      (event) => {
        if (reduceMotion.matches) return;
        pointer.tx = clamp((event.clientX / window.innerWidth - 0.5) * 2, -1, 1);
        pointer.ty = clamp((event.clientY / window.innerHeight - 0.5) * 2, -1, 1);
      },
      { passive: true }
    );

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          visible = entries[0] ? entries[0].isIntersecting : true;
          if (visible) schedule();
        },
        { threshold: 0.01 }
      );
      observer.observe(canvas);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) schedule();
    });

    const themeObserver = new MutationObserver(() => {
      draw(performance.now());
    });
    themeObserver.observe(html, { attributes: true, attributeFilter: ['data-theme'] });

    if ('ResizeObserver' in window) {
      const resizeObserver = new ResizeObserver(() => resize());
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }

    if (typeof reduceMotion.addEventListener === 'function') {
      reduceMotion.addEventListener('change', () => {
        if (reduceMotion.matches) {
          draw(performance.now());
        } else {
          started = performance.now();
          schedule();
        }
      });
    }

    resize();
    schedule();
  }
  $$('[data-horizon]').forEach(initHorizon);

  /* ------------------------------------------------------------------ *
   * Screenshot gallery + native dialog lightbox
   * ------------------------------------------------------------------ */
  const gallery = $('[data-gallery]');
  if (gallery) {
    const mainImage = $('[data-gallery-image]', gallery);
    const titleEl = $('[data-gallery-title]', gallery);
    const captionEl = $('[data-gallery-caption]', gallery);
    const thumbs = $$('[data-gallery-thumb]', gallery);
    const expand = $('[data-gallery-expand]', gallery);
    const lightbox = $('[data-lightbox]');
    const lightboxImage = lightbox ? $('[data-lightbox-image]', lightbox) : null;
    const lightboxTitle = lightbox ? $('[data-lightbox-title]', lightbox) : null;
    const lightboxCaption = lightbox ? $('[data-lightbox-caption]', lightbox) : null;
    const lightboxClose = lightbox ? $('[data-lightbox-close]', lightbox) : null;
    let current = Math.max(
      0,
      thumbs.findIndex((thumb) => thumb.getAttribute('aria-pressed') === 'true')
    );
    let switchTimer = 0;

    function select(index, focusThumb) {
      const thumb = thumbs[index];
      if (!thumb || !mainImage) return;
      current = index;
      thumbs.forEach((item, i) => item.setAttribute('aria-pressed', String(i === index)));
      const src = thumb.getAttribute('data-src') || '';
      const full = thumb.getAttribute('data-full') || src;
      const alt = thumb.getAttribute('data-alt') || '';
      const title = thumb.getAttribute('data-title') || '';
      const caption = thumb.getAttribute('data-caption') || '';
      const apply = () => {
        mainImage.src = src;
        mainImage.alt = alt;
        if (titleEl) titleEl.textContent = title;
        if (captionEl) captionEl.textContent = caption;
        mainImage.classList.remove('is-switching');
      };
      if (reduceMotion.matches) {
        apply();
      } else {
        mainImage.classList.add('is-switching');
        const preload = new Image();
        preload.onload = apply;
        preload.onerror = apply;
        preload.src = src;
        window.clearTimeout(switchTimer);
        switchTimer = window.setTimeout(apply, 500);
      }
      if (expand) {
        expand.setAttribute('data-full', full);
        expand.setAttribute('data-alt', alt);
      }
      if (focusThumb) thumb.focus();
    }

    thumbs.forEach((thumb, index) => {
      thumb.addEventListener('click', () => select(index));
      thumb.addEventListener('keydown', (event) => {
        let next = null;
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % thumbs.length;
        if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + thumbs.length) % thumbs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = thumbs.length - 1;
        if (next === null) return;
        event.preventDefault();
        select(next, true);
      });
    });

    if (expand && lightbox && typeof lightbox.showModal === 'function') {
      expand.addEventListener('click', () => {
        const thumb = thumbs[current];
        if (!thumb || !lightboxImage) return;
        lightboxImage.src = thumb.getAttribute('data-full') || thumb.getAttribute('data-src') || '';
        lightboxImage.alt = thumb.getAttribute('data-alt') || '';
        if (lightboxTitle) lightboxTitle.textContent = thumb.getAttribute('data-title') || '';
        if (lightboxCaption) lightboxCaption.textContent = thumb.getAttribute('data-caption') || '';
        lightbox.showModal();
      });
      if (lightboxClose) lightboxClose.addEventListener('click', () => lightbox.close());
      lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox) lightbox.close();
      });
    } else if (expand) {
      expand.hidden = true;
    }
  }

  /* ------------------------------------------------------------------ *
   * Easy-install wizard
   * ------------------------------------------------------------------ */
  const installRoot = $('[data-install]');
  if (installRoot) {
    const dataEl = $('#install-data');
    let data = null;
    try {
      data = dataEl ? JSON.parse(dataEl.textContent || '{}') : null;
    } catch (error) {
      data = null;
    }

    if (data && data.artifacts) {
      const downloadsBase = installRoot.getAttribute('data-downloads') || '../downloads/';
      const storageKey = 'cove-install-progress-v1';
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
      const isWindows = /Win/i.test(navigator.platform || navigator.userAgent || '');
      const state = {
        browser: detectBrowser(),
        os: coarse ? (isMac ? 'macos' : isWindows ? 'windows' : 'linux') : isMac ? 'macos' : isWindows ? 'windows' : 'linux',
        checks: loadChecks()
      };

      function detectBrowser() {
        const ua = navigator.userAgent || '';
        if (/Firefox\//.test(ua) || /Zen\//.test(ua)) return 'firefox';
        if (navigator.brave && typeof navigator.brave.isBrave === 'function') return 'brave';
        if (/Edg\//.test(ua)) return 'edge';
        if (/Arc\//.test(ua) || /ArcBrowser/i.test(ua)) return 'arc';
        if (/Chrome\//.test(ua) && !/Edg\/|OPR\//.test(ua)) return 'chrome';
        return 'chrome';
      }

      function loadChecks() {
        try {
          const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
          return saved && typeof saved === 'object' ? saved : {};
        } catch (error) {
          return {};
        }
      }

      function saveChecks() {
        try {
          localStorage.setItem(storageKey, JSON.stringify(state.checks));
        } catch (error) {
          /* ignore */
        }
      }

      const BROWSERS = {
        chrome: {
          family: 'chromium',
          name: 'Chrome',
          logo: 'C',
          extensionsUrl: 'chrome://extensions',
          cardTitle: 'Chrome, Brave, Arc, or Edge',
          cardNote: 'Manifest V3 unpacked extension'
        },
        brave: {
          family: 'chromium',
          name: 'Brave',
          logo: 'B',
          extensionsUrl: 'brave://extensions',
          cardTitle: 'Chrome, Brave, Arc, or Edge',
          cardNote: 'Manifest V3 unpacked extension'
        },
        arc: {
          family: 'chromium',
          name: 'Arc',
          logo: 'A',
          extensionsUrl: 'arc://extensions',
          cardTitle: 'Chrome, Brave, Arc, or Edge',
          cardNote: 'Manifest V3 unpacked extension'
        },
        edge: {
          family: 'chromium',
          name: 'Edge',
          logo: 'E',
          extensionsUrl: 'edge://extensions',
          cardTitle: 'Chrome, Brave, Arc, or Edge',
          cardNote: 'Manifest V3 unpacked extension'
        },
        firefox: {
          family: 'firefox',
          name: 'Firefox & Zen',
          logo: 'F',
          extensionsUrl: 'about:debugging#/runtime/this-firefox',
          cardTitle: 'Firefox 140+ or Zen',
          cardNote: 'Manifest V3 temporary or unsigned install'
        }
      };

      const OS_LABELS = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
      const stepsEl = $('#install-steps');
      const progressEl = $('#install-progress');
      const progressText = $('#install-progress-text');
      const browserLabel = $('#install-browser-label');
      const downloadName = $('#install-download-name');
      const downloadSize = $('#install-download-size');
      const downloadSha = $('#install-download-sha');
      const downloadLink = $('#install-download-link');
      const commandEl = $('#install-command');
      const verifyEl = $('#install-verify');
      const noteEl = $('#install-note');
      const live = $('#install-live');
      const resetBtn = $('[data-install-reset]');

      function commandFor(browser, os, file) {
        const url = `${data.origin}/downloads/${file}`;
        if (os === 'windows') {
          return `$d = "$HOME\\Cove-Extension"; New-Item -ItemType Directory -Force $d | Out-Null; Invoke-WebRequest "${url}" -OutFile "$d\\cove.zip"; Expand-Archive -Force "$d\\cove.zip" $d; Start-Process explorer $d`;
        }
        const opener = os === 'macos' ? 'open ~/Cove-Extension' : 'xdg-open ~/Cove-Extension';
        return `mkdir -p ~/Cove-Extension && curl -fL "${url}" -o /tmp/cove.zip && unzip -o /tmp/cove.zip -d ~/Cove-Extension && ${opener}`;
      }

      function verifyFor(os) {
        if (os === 'windows') return 'Get-FileHash "$HOME\\Cove-Extension\\cove.zip" -Algorithm SHA256';
        if (os === 'macos') return 'shasum -a 256 /tmp/cove.zip';
        return 'sha256sum /tmp/cove.zip';
      }

      function stepsFor(browserKey, os) {
        const browser = BROWSERS[browserKey];
        const home = os === 'windows' ? '%USERPROFILE%\\Cove-Extension' : '~/Cove-Extension';
        if (browser.family === 'chromium') {
          return [
            {
              title: 'Download and unzip',
              html: `Run the one-line command on the right, or press <strong>Download</strong>. It saves the archive and unpacks Cove into <code>${home}</code>. Keep that folder where it is.`
            },
            {
              title: `Open ${browser.extensionsUrl}`,
              html: `Paste <code>${browser.extensionsUrl}</code> into your address bar and press Enter. Browsers block websites from opening their internal pages for you. <button class="copy-btn" type="button" data-copy="${browser.extensionsUrl}">Copy URL</button>`
            },
            {
              title: 'Turn on Developer mode',
              html: 'Switch on <strong>Developer mode</strong> (top-right in Chrome, Edge, and Brave; visible on the extensions page in Arc). Keep it on — unpacked extensions need it to stay loaded.'
            },
            {
              title: 'Load the unpacked folder',
              html: `Click <strong>Load unpacked</strong> and choose the <code>Cove-Extension</code> folder that contains <code>manifest.json</code>. If the button is greyed out, Developer mode is still off.`
            },
            {
              title: 'Open a new tab',
              html: 'Cove becomes your new tab right away. The <strong>Welcome to Cove</strong> tour explains the five network defaults and lets you switch each one off. Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> for the command palette.'
            }
          ];
        }
        return [
          {
            title: 'Download and unzip',
            html: `Run the one-line command on the right, or press <strong>Download</strong>. It saves the archive and unpacks Cove into <code>${home}</code>. Keep that folder where it is.`
          },
          {
            title: 'Open the debugging page',
            html: 'Paste <code>about:debugging#/runtime/this-firefox</code> into your address bar and press Enter. <button class="copy-btn" type="button" data-copy="about:debugging#/runtime/this-firefox">Copy URL</button>'
          },
          {
            title: 'Load Temporary Add-on',
            html: 'Click <strong>Load Temporary Add-on</strong> and select <code>manifest.json</code> inside the <code>Cove-Extension</code> folder. Firefox and Zen keep it loaded until you restart the browser.'
          },
          {
            title: 'Make it persistent (optional)',
            html: 'Release Firefox only keeps signed add-ons. For a persistent unsigned install, open <code>about:config</code> in <strong>Firefox Developer Edition</strong> or <strong>Nightly</strong>, set <code>xpinstall.signatures.required</code> to <code>false</code>, then open <code>about:addons</code> → gear → <strong>Install Add-on From File</strong> and choose the downloaded Firefox ZIP. Cove is not on addons.mozilla.org yet.'
          },
          {
            title: 'Open a new tab',
            html: 'Cove becomes your new tab. The <strong>Welcome to Cove</strong> tour explains the five network defaults and lets you switch each one off.'
          }
        ];
      }

      function renderSteps() {
        const browser = BROWSERS[state.browser];
        const key = browser.family;
        const artifact = data.artifacts[key] || {};
        const steps = stepsFor(state.browser, state.os);
        stepsEl.innerHTML = steps
          .map((step, index) => {
            const id = `step-${state.browser}-${index + 1}`;
            const checked = Boolean(state.checks[id]);
            return `<li class="step${checked ? ' is-done' : ''}">
              <label for="${id}">
                <input type="checkbox" id="${id}" data-step-check="${id}"${checked ? ' checked' : ''}>
                <span class="step__body">
                  <span class="step__title">${step.title}</span>
                  <span class="step__text">${step.html}</span>
                </span>
              </label>
            </li>`;
          })
          .join('');

        const done = steps.filter((_, index) => state.checks[`step-${state.browser}-${index + 1}`]).length;
        if (progressEl) {
          progressEl.max = steps.length;
          progressEl.value = done;
        }
        if (progressText) progressText.textContent = `${done} of ${steps.length} steps complete`;

        if (browserLabel) browserLabel.textContent = `${browser.name} on ${OS_LABELS[state.os]}`;
        if (downloadLink) {
          downloadLink.href = `${downloadsBase}${artifact.filename || ''}`;
          downloadLink.setAttribute('download', artifact.filename || '');
        }
        if (downloadName) downloadName.textContent = artifact.filename || 'Release archive';
        if (downloadSize) downloadSize.textContent = artifact.sizeLabel || 'See manifest';
        if (downloadSha) downloadSha.textContent = artifact.sha256 || 'See SHA256SUMS.txt';
        if (noteEl) {
          noteEl.innerHTML =
            browser.family === 'chromium'
              ? '<strong>Also works with</strong> Brave (<code>brave://extensions</code>), Arc (<code>arc://extensions</code>), and Edge (<code>edge://extensions</code>).'
              : '<strong>Heads up:</strong> Firefox stable requires signed add-ons for permanent installs. Temporary loading from <code>about:debugging</code> works today; store submission is on the roadmap.';
        }

        // Keep button + segmented UI in sync.
        $$('[data-browser-choice]').forEach((button) => {
          button.setAttribute('aria-pressed', String(button.getAttribute('data-browser-choice') === state.browser));
        });
        $$('[data-os-choice]').forEach((button) => {
          button.setAttribute('aria-pressed', String(button.getAttribute('data-os-choice') === state.os));
        });
      }

      function renderDownloads() {
        const browser = BROWSERS[state.browser];
        const key = browser.family;
        const artifact = data.artifacts[key] || {};
        if (commandEl) commandEl.textContent = commandFor(browser, state.os, artifact.filename || '');
        if (verifyEl) verifyEl.textContent = verifyFor(state.os);
      }

      function updateAll(announcement) {
        renderSteps();
        renderDownloads();
        if (announcement && live) {
          live.textContent = `Showing install steps for ${BROWSERS[state.browser].name} on ${OS_LABELS[state.os]}.`;
        }
      }

      $$('[data-browser-choice]').forEach((button) => {
        button.addEventListener('click', () => {
          const value = button.getAttribute('data-browser-choice');
          if (!BROWSERS[value] || value === state.browser) return;
          state.browser = value;
          updateAll(true);
        });
      });
      $$('[data-os-choice]').forEach((button) => {
        button.addEventListener('click', () => {
          const value = button.getAttribute('data-os-choice');
          if (!OS_LABELS[value] || value === state.os) return;
          state.os = value;
          updateAll(true);
        });
      });

      stepsEl.addEventListener('change', (event) => {
        const input = event.target.closest('[data-step-check]');
        if (!input) return;
        const id = input.getAttribute('data-step-check');
        if (input.checked) state.checks[id] = true;
        else delete state.checks[id];
        input.closest('.step').classList.toggle('is-done', input.checked);
        saveChecks();
        const total = stepsEl.querySelectorAll('[data-step-check]').length;
        const done = stepsEl.querySelectorAll('[data-step-check]:checked').length;
        if (progressEl) progressEl.value = done;
        if (progressText) progressText.textContent = `${done} of ${total} steps complete`;
      });

      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.checks = {};
          saveChecks();
          renderSteps();
          if (live) live.textContent = 'Install checklist reset.';
        });
      }

      updateAll(false);
    }
  }
})();
