
    'use strict';

    /* ============ CUSTOM CURSOR ============ */
    // Skip cursor entirely on touch devices
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const dot  = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    let mx = -100, my = -100;
    let rx = -100, ry = -100;

    document.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      dot.style.left  = mx + 'px';
      dot.style.top   = my + 'px';
    });

    // Lagged ring
    (function animRing() {
      rx += (mx - rx) * 0.12;
      ry += (my - ry) * 0.12;
      ring.style.left = rx + 'px';
      ring.style.top  = ry + 'px';
      requestAnimationFrame(animRing);
    })();

    // Hover state on interactive elements
    const hoverEls = document.querySelectorAll(
      'a, button, .slider-handle, .service-card, .tool-badge'
    );
    hoverEls.forEach(el => {
      el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
      el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
    });

    // Hide cursor when leaving window
    document.addEventListener('mouseleave', () => {
      dot.style.opacity = '0'; ring.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
      dot.style.opacity = '1'; ring.style.opacity = '1';
    });
    } // end touch device check


    /* ============ NAVBAR SCROLL ============ */
    const navbar = document.getElementById('navbar');
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });


    /* ============ ACTIVE NAV LINKS ============ */
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-links a');

    function updateActiveNav() {
      const scrollY = window.scrollY + window.innerHeight * 0.4;
      let current = '';
      sections.forEach(sec => {
        if (sec.offsetTop <= scrollY) current = sec.id;
      });
      navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + current);
      });
    }

    window.addEventListener('scroll', updateActiveNav, { passive: true });
    updateActiveNav();


    /* ============ REVEAL ON SCROLL ============ */
    /* ================================================================
       ANIMATION SYSTEM
       1. Scroll progress bar
       2. Word split + stagger
       3. IntersectionObserver (reveal / reveal-left / reveal-right / reveal-scale / reveal-wipe / section-line)
       4. Counter animation
       5. Marquee ticker
    ================================================================ */

    /* --- 1. Scroll progress bar --- */
    const progressBar = document.getElementById('scroll-progress');
    window.addEventListener('scroll', () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = (window.scrollY / max * 100) + '%';
    }, { passive: true });

    /* --- 2. Word split --- */
    function splitWords(el) {
      const nodes = [...el.childNodes];
      el.innerHTML = '';
      nodes.forEach(node => {
        if (node.nodeType === 3) { // text node
          node.textContent.split(/(\s+)/).forEach(part => {
            if (/^\s+$/.test(part)) {
              el.appendChild(document.createTextNode(part));
            } else if (part) {
              const wrap = document.createElement('span');
              wrap.className = 'split-word';
              const inner = document.createElement('span');
              inner.className = 'split-word-inner';
              inner.textContent = part;
              wrap.appendChild(inner);
              el.appendChild(wrap);
            }
          });
        } else if (node.nodeType === 1) { // element (e.g. <em>)
          const wrap = document.createElement('span');
          wrap.className = 'split-word';
          const inner = document.createElement('span');
          inner.className = 'split-word-inner';
          inner.appendChild(node.cloneNode(true));
          wrap.appendChild(inner);
          el.appendChild(wrap);
        }
      });
    }

    document.querySelectorAll('[data-split]').forEach(el => splitWords(el));

    /* --- 3. Universal IntersectionObserver --- */
    const observerOpts = { threshold: 0.12, rootMargin: '0px 0px -40px 0px' };

    function makeObs(selector) {
      const obs = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            const el = e.target;
            // stagger split-word children
            if (el.hasAttribute('data-split')) {
              el.querySelectorAll('.split-word').forEach((w, i) => {
                w.style.transitionDelay = (i * 0.06) + 's';
                w.classList.add('revealed');
              });
            } else {
              el.classList.add('revealed');
            }
            obs.unobserve(el);
          }
        });
      }, observerOpts);
      document.querySelectorAll(selector).forEach(el => obs.observe(el));
    }

    makeObs('.reveal');
    makeObs('.reveal-left');
    makeObs('.reveal-right');
    makeObs('.reveal-scale');
    makeObs('.reveal-wipe');
    makeObs('[data-split]');

    // Section lines
    const lineObs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('revealed');
          lineObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.5 });
    document.querySelectorAll('.section-line').forEach(el => lineObs.observe(el));

    /* --- 4. Counter animation --- */
    function animateCounter(el) {
      const target = parseInt(el.dataset.target, 10);
      const dur    = 1800;
      const start  = performance.now();
      function tick(now) {
        const p = Math.min((now - start) / dur, 1);
        // ease out cubic
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.floor(eased * target);
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = target;
      }
      requestAnimationFrame(tick);
    }

    const counterObs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          animateCounter(e.target);
          counterObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.5 });
    document.querySelectorAll('.counter-val').forEach(el => counterObs.observe(el));

    /* --- 5. Marquee — pause on hover already handled via CSS --- */


    /* ============ BEFORE/AFTER SLIDERS ============ */
    function initSlider(card) {
      const wrapper = card.querySelector('.slider-wrapper');
      const after   = card.querySelector('.slide-after');
      const handle  = card.querySelector('.slider-handle');
      let dragging  = false;
      let pct = 50;

      function setPos(x) {
        const rect = wrapper.getBoundingClientRect();
        pct = Math.max(2, Math.min(98, ((x - rect.left) / rect.width) * 100));
        after.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
        handle.style.left = pct + '%';
      }

      // Set initial
      after.style.clipPath = 'inset(0 50% 0 0)';

      handle.addEventListener('mousedown',  e => { dragging = true; e.preventDefault(); });
      handle.addEventListener('touchstart', e => { dragging = true; e.preventDefault(); }, { passive: false });

      window.addEventListener('mousemove', e => { if (dragging) setPos(e.clientX); });
      window.addEventListener('touchmove', e => {
        if (dragging) setPos(e.touches[0].clientX);
      }, { passive: true });

      window.addEventListener('mouseup',  () => dragging = false);
      window.addEventListener('touchend', () => dragging = false);

      // Click anywhere on wrapper to jump
      wrapper.addEventListener('click', e => {
        if (!dragging) setPos(e.clientX);
      });

      // Keyboard accessibility on handle
      handle.setAttribute('tabindex', '0');
      handle.setAttribute('role', 'slider');
      handle.setAttribute('aria-label', 'Before/after comparison slider');
      handle.setAttribute('aria-valuemin', '0');
      handle.setAttribute('aria-valuemax', '100');
      handle.setAttribute('aria-valuenow', '50');

      handle.addEventListener('keydown', e => {
        const step = e.shiftKey ? 10 : 2;
        if (e.key === 'ArrowLeft')  { pct = Math.max(2, pct - step);  }
        if (e.key === 'ArrowRight') { pct = Math.min(98, pct + step); }
        after.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
        handle.style.left = pct + '%';
        handle.setAttribute('aria-valuenow', Math.round(pct));
        e.preventDefault();
      });
    }

    document.querySelectorAll('.slider-card').forEach(initSlider);


    /* ============ MOBILE NAV ============ */
    const hamburger  = document.getElementById('hamburger');
    const mobileNav  = document.getElementById('mobile-nav');
    const mobileLinks = mobileNav.querySelectorAll('.mobile-nav-link');

    hamburger.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });


    /* ============ SMOOTH SCROLL ============ */
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', e => {
        const target = document.querySelector(anchor.getAttribute('href'));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });


    /* ============================================================
       LIQUID GLASS — Modular Animation System
       Spring-physics blob · Canvas radial glow · Shimmer sweep
       Tilt reflection · Border breath · Scale lift
    ============================================================ */
    class LiquidGlass {
      constructor(el, opts = {}) {
        this.el       = el;
        this.opts     = Object.assign({
          color:        '232,213,163',
          blobStrength:  0.55,
          shimmer:       true,
          tilt:          true,
          lift:          3,
          scale:         1.0,
          borderGlow:    true,
          spring:        { stiffness: 280, damping: 22, mass: 1 },
        }, opts);

        this._mx = 0.5; this._my = 0.5;
        this._bx = 0.5; this._by = 0.5;
        this._vx = 0;   this._vy = 0;
        this._hovered = false;
        this._rafId   = null;
        this._entered = false;

        this._build();
        this._bind();
      }

      _build() {
        const el = this.el;
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';

        this._canvas = document.createElement('canvas');
        this._canvas.className = 'lg-canvas';
        this._ctx = this._canvas.getContext('2d');
        el.appendChild(this._canvas);

        this._highlight = document.createElement('div');
        this._highlight.className = 'lg-highlight';
        el.appendChild(this._highlight);

        if (this.opts.shimmer) {
          this._shimmer = document.createElement('div');
          this._shimmer.className = 'lg-shimmer';
          el.appendChild(this._shimmer);
        }

        this._resize();
      }

      _resize() {
        const r = this.el.getBoundingClientRect();
        this._w = r.width  || this.el.offsetWidth;
        this._h = r.height || this.el.offsetHeight;
        this._canvas.width  = this._w;
        this._canvas.height = this._h;
      }

      _bind() {
        const el = this.el;
        this._onMove  = e => this._move(e);
        this._onEnter = e => this._enter(e);
        this._onLeave = ()  => this._leave();
        el.addEventListener('mousemove',  this._onMove,  { passive: true });
        el.addEventListener('mouseenter', this._onEnter, { passive: true });
        el.addEventListener('mouseleave', this._onLeave, { passive: true });
        this._ro = new ResizeObserver(() => this._resize());
        this._ro.observe(el);
      }

      _move(e) {
        const r = this.el.getBoundingClientRect();
        this._mx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        this._my = Math.min(1, Math.max(0, (e.clientY - r.top)  / r.height));
      }

      _enter(e) {
        this._hovered = true;
        this._entered = true;
        this.el.classList.add('lg-active');
        this._move(e);
        this._bx = this._mx; this._by = this._my;
        this._vx = 0;        this._vy = 0;
        if (!this._rafId) this._rafId = requestAnimationFrame(this._tick.bind(this));

        this.el.style.transition =
          `transform 200ms var(--ease-out),
           box-shadow 200ms var(--ease-out),
           border-color 200ms var(--ease-out)`;
        this.el.style.transform = `translateY(-${this.opts.lift}px) scale(${this.opts.scale})`;
        if (this.opts.borderGlow) {
          this.el.style.borderColor = `rgba(${this.opts.color},0.65)`;
          this.el.style.boxShadow   =
            `inset 0 1.5px 0 rgba(255,255,255,0.18),
             inset 0 -1px 0 rgba(0,0,0,0.12),
             0 8px 36px rgba(${this.opts.color},0.22),
             0 0 0 1px rgba(${this.opts.color},0.1)`;
        }

        if (this.opts.shimmer && this._shimmer) {
          this._shimmer.classList.remove('lg-sweep');
          void this._shimmer.offsetWidth;
          this._shimmer.classList.add('lg-sweep');
        }
      }

      _leave() {
        this._hovered = false;
        this.el.classList.remove('lg-active');
        this.el.style.transition =
          `transform 150ms var(--ease-in),
           box-shadow 150ms var(--ease-in),
           border-color 150ms var(--ease-in)`;
        this.el.style.transform   = '';
        this.el.style.borderColor = '';
        this.el.style.boxShadow   = '';
      }

      _tick() {
        const { stiffness: k, damping: d, mass: m } = this.opts.spring;
        const dt = 1 / 60;

        const ax = (-k * (this._bx - this._mx) - d * this._vx) / m;
        const ay = (-k * (this._by - this._my) - d * this._vy) / m;
        this._vx += ax * dt;
        this._vy += ay * dt;
        this._bx += this._vx * dt;
        this._by += this._vy * dt;

        this._draw();

        if (this.opts.tilt) {
          const tx = (this._bx - 0.5) * 6;
          const ty = (this._by - 0.5) * 4;
          if (this._hovered) {
            this.el.style.transform =
              `translateY(-${this.opts.lift}px) scale(${this.opts.scale}) rotateX(${-ty}deg) rotateY(${tx}deg)`;
          }
        }

        const settled =
          Math.abs(this._vx) < 0.0005 && Math.abs(this._vy) < 0.0005 &&
          Math.abs(this._bx - this._mx) < 0.001 &&
          Math.abs(this._by - this._my) < 0.001;

        if (!settled || this._hovered) {
          this._rafId = requestAnimationFrame(this._tick.bind(this));
        } else {
          this._rafId = null;
          if (!this._hovered) this._draw(true);
        }
      }

      _draw(fadeOut = false) {
        const { _ctx: ctx, _w: w, _h: h, _bx: bx, _by: by } = this;
        ctx.clearRect(0, 0, w, h);
        if (fadeOut) return;

        const cx = bx * w;
        const cy = by * h;
        const r  = Math.max(w, h) * 0.75;
        const c  = this.opts.color;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0,    `rgba(${c}, ${this.opts.blobStrength})`);
        grad.addColorStop(0.35, `rgba(${c}, ${this.opts.blobStrength * 0.35})`);
        grad.addColorStop(0.7,  `rgba(${c}, 0.04)`);
        grad.addColorStop(1,    `rgba(${c}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        const sg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.18);
        sg.addColorStop(0,   'rgba(255,255,255,0.18)');
        sg.addColorStop(0.5, 'rgba(255,255,255,0.05)');
        sg.addColorStop(1,   'rgba(255,255,255,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, w, h);
      }

      destroy() {
        this.el.removeEventListener('mousemove',  this._onMove);
        this.el.removeEventListener('mouseenter', this._onEnter);
        this.el.removeEventListener('mouseleave', this._onLeave);
        if (this._rafId) cancelAnimationFrame(this._rafId);
        if (this._ro)    this._ro.disconnect();
        this._canvas.remove();
        this._highlight.remove();
        if (this._shimmer) this._shimmer.remove();
      }
    }

    function applyLiquidGlass() {
      document.querySelectorAll('.btn-primary').forEach(el => {
        if (!el._lg) el._lg = new LiquidGlass(el, { lift: 3, blobStrength: 0.6, shimmer: true, tilt: true });
      });
      document.querySelectorAll('.nav-cta').forEach(el => {
        if (!el._lg) el._lg = new LiquidGlass(el, { lift: 2, blobStrength: 0.45, shimmer: true, tilt: false });
      });
      document.querySelectorAll('.tool-badge').forEach(el => {
        if (!el._lg) el._lg = new LiquidGlass(el, { lift: 2, blobStrength: 0.4, shimmer: true, tilt: false });
      });
      document.querySelectorAll('.contact-detail-icon').forEach(el => {
        if (!el._lg) el._lg = new LiquidGlass(el, { lift: 2, blobStrength: 0.5, shimmer: false, tilt: false });
      });
    }

    applyLiquidGlass();

    /* ================================================================
       PROCESS — Scroll reveal + active node + spine fill
    ================================================================ */
    (function initProcess() {
      const rows = document.querySelectorAll('[data-ps]');
      if (!rows.length) return;

      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          entry.target.classList.toggle('is-visible', entry.isIntersecting);
          entry.target.classList.toggle('is-active',  entry.isIntersecting);
        });
      }, { rootMargin: '-15% 0px -15% 0px', threshold: 0 });

      rows.forEach(r => observer.observe(r));
    })();

    /* ================================================================
       SLIDER MODALS — open/close + drag init
    ================================================================ */
    function openSliderModal(id) {
      const overlay = document.getElementById(id);
      if (!overlay) return;
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
      // Init slider inside modal if not already done
      const wrapper = overlay.querySelector('.slider-modal-wrapper');
      if (wrapper && !wrapper._sliderInit) {
        initSlider(wrapper);
        wrapper._sliderInit = true;
      }
    }
    function closeSliderModal(id) {
      const overlay = document.getElementById(id);
      if (!overlay) return;
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }
    // Close on backdrop click or Escape
    document.querySelectorAll('.slider-modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', e => {
        if (e.target === overlay) closeSliderModal(overlay.id);
      });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.slider-modal-overlay.open').forEach(o => closeSliderModal(o.id));
      }
    });


    (function initPricingModal() {
      const modals = document.querySelectorAll('.pricing-modal-overlay');
      modals.forEach(overlay => {
        overlay.addEventListener('click', e => {
          if (e.target === overlay) overlay.classList.remove('open');
        });
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          modals.forEach(m => m.classList.remove('open'));
        }
      });
    })();

    /* ================================================================
       EFFECT 1 — AURORA BACKGROUND
       Animated mesh of colour orbs on canvas — React Bits Aurora port
    ================================================================ */
    (function initAurora() {
      const canvas = document.getElementById('aurora-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let W, H, orbs, mouseX = 0.5, mouseY = 0.5;

      const ACCENT = [232, 213, 163];  // champagne
      const DEEP   = [20,  14,   8];   // dark warm

      function resize() {
        W = canvas.width  = canvas.offsetWidth;
        H = canvas.height = canvas.offsetHeight;
      }

      function makeOrbs() {
        orbs = [
          { x: 0.75, y: 0.2,  r: 0.55, vx: 0.00008, vy: 0.00012, phase: 0,    a: 0.07 },
          { x: 0.2,  y: 0.65, r: 0.45, vx: -0.00006, vy: 0.00009, phase: 1.5, a: 0.055 },
          { x: 0.5,  y: 0.5,  r: 0.35, vx: 0.00010, vy: -0.00007, phase: 3.1, a: 0.045 },
          { x: 0.85, y: 0.8,  r: 0.30, vx: -0.00009, vy: -0.0001, phase: 4.7, a: 0.04  },
        ];
      }

      let t = 0;
      function draw() {
        t += 0.5;
        ctx.clearRect(0, 0, W, H);

        orbs.forEach((o, i) => {
          // Gentle drift + mouse parallax
          o.phase += 0.003;
          const px = o.x + Math.sin(o.phase) * 0.08 + (mouseX - 0.5) * 0.04 * (i % 2 === 0 ? 1 : -1);
          const py = o.y + Math.cos(o.phase * 0.7) * 0.06 + (mouseY - 0.5) * 0.03 * (i % 2 === 0 ? -1 : 1);

          const cx = px * W;
          const cy = py * H;
          const rad = o.r * Math.max(W, H);

          const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
          grad.addColorStop(0,   `rgba(${ACCENT},${o.a})`);
          grad.addColorStop(0.4, `rgba(${ACCENT},${o.a * 0.4})`);
          grad.addColorStop(1,   `rgba(${DEEP},0)`);

          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, W, H);
        });

        requestAnimationFrame(draw);
      }

      window.addEventListener('mousemove', e => {
        mouseX = e.clientX / window.innerWidth;
        mouseY = e.clientY / window.innerHeight;
      }, { passive: true });

      window.addEventListener('resize', () => { resize(); }, { passive: true });
      resize();
      makeOrbs();
      draw();
    })();


    /* ================================================================
       EFFECT 4 — BLUR TEXT REVEAL
       React Bits BlurText port — chars fade from blur on scroll
    ================================================================ */
    (function initBlurText() {
      function blurSplit(el) {
        const nodes = [...el.childNodes];
        el.innerHTML = '';
        let charIndex = 0;

        nodes.forEach(node => {
          if (node.nodeType === 3) {
            // plain text — split char by char
            [...node.textContent].forEach(ch => {
              if (ch === ' ') {
                el.appendChild(document.createTextNode(' '));
              } else {
                const span = document.createElement('span');
                span.className = 'blur-char';
                span.textContent = ch;
                span.dataset.i = charIndex++;
                el.appendChild(span);
              }
            });
          } else if (node.nodeName === 'EM') {
            // em tag — treat as one unit
            const span = document.createElement('span');
            span.className = 'blur-char blur-char-em';
            span.textContent = node.textContent;
            span.dataset.i = charIndex++;
            el.appendChild(span);
          }
        });
      }

      document.querySelectorAll('[data-blur]').forEach(el => {
        blurSplit(el);

        const obs = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              el.querySelectorAll('.blur-char').forEach((ch, i) => {
                setTimeout(() => ch.classList.add('revealed'), i * 28);
              });
              obs.unobserve(el);
            }
          });
        }, { threshold: 0.15 });
        obs.observe(el);
      });
    })();


    /* ================================================================
       EFFECT 5 — HERO CURSOR PARALLAX
       Background orbs respond to mouse (already in aurora) +
       hero content shifts subtly with cursor
    ================================================================ */
    (function initHeroParallax() {
      const heroInner = document.querySelector('.hero-inner');
      if (!heroInner) return;

      let tx = 0, ty = 0, cx = 0, cy = 0;

      document.addEventListener('mousemove', e => {
        // Only active when hero is in view
        if (window.scrollY > window.innerHeight) return;
        tx = (e.clientX / window.innerWidth  - 0.5) * 12;
        ty = (e.clientY / window.innerHeight - 0.5) *  8;
      }, { passive: true });

      (function animParallax() {
        cx += (tx - cx) * 0.06;
        cy += (ty - cy) * 0.06;
        if (Math.abs(cx) > 0.01 || Math.abs(cy) > 0.01) {
          heroInner.style.transform = `translate(${cx}px, ${cy}px)`;
        }
        requestAnimationFrame(animParallax);
      })();
    })();


    /* ================================================================
       HERO LINES (keep)
    ================================================================ */
    const heroLineEls = document.querySelectorAll('.hero-lines span');
    const widths = ['120px','80px','160px','60px','100px'];
    heroLineEls.forEach((l, i) => { l.style.width = widths[i]; });


    /* ============ REDUCED MOTION ============ */
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll(
        '.reveal, .reveal-left, .reveal-right, .reveal-scale, .reveal-wipe, .section-line'
      ).forEach(el => el.classList.add('revealed'));
      document.querySelectorAll('[data-split]').forEach(el => {
        el.querySelectorAll('.split-word').forEach(w => w.classList.add('revealed'));
      });
      // Instantly reveal blur chars too
      document.querySelectorAll('.blur-char').forEach(c => c.classList.add('revealed'));
      // Kill aurora animation
      const auroraCanvas = document.getElementById('aurora-canvas');
      if (auroraCanvas) auroraCanvas.style.opacity = '0.3';
    }


    /* ============ INIT ============ */
    // Trigger reveals for elements already in viewport on load
    setTimeout(() => {
      const allAnimated = document.querySelectorAll(
        '.reveal, .reveal-left, .reveal-right, .reveal-scale, .reveal-wipe, [data-split], .section-line'
      );
      allAnimated.forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) {
