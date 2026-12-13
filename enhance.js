'use strict';
/**
 * enhance.js — modern UI extras, loaded after script.js.
 *  - Scroll progress bar, hero parallax, particle network, cursor glow
 *  - Card spotlight + 3D tilt, magnetic buttons, tools marquee
 *  - Timeline line that fills on scroll, title reveals, floating back-to-top
 *  - Animated stat counters
 *  - Circular-reveal theme switch (View Transitions API)
 * Everything is optional: if this file fails, the site still works.
 */
(function () {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer  = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;

  /* ── Scroll progress + hero parallax ──────── */
  const bar = document.createElement('div');
  bar.id = 'scroll-progress';
  document.body.prepend(bar);

  const hero   = document.getElementById('hero');
  const heroBg = hero && hero.querySelector('.hero-bg');

  function onScroll() {
    const max = root.scrollHeight - root.clientHeight;
    bar.style.transform = `scaleX(${max > 0 ? root.scrollTop / max : 0})`;
    if (heroBg && !reduceMotion && root.scrollTop < innerHeight * 1.2) {
      heroBg.style.transform = `translateY(${root.scrollTop * 0.25}px)`;
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ── Hero: particle network ───────────────── */
  if (heroBg && !reduceMotion) {
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    heroBg.prepend(canvas);
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, pts = [], color = '0,212,255', visible = true;

    function readColor() {
      const hex = getComputedStyle(root).getPropertyValue('--accent').trim();
      const m = /^#([0-9a-f]{6})$/i.exec(hex);
      if (m) {
        const n = parseInt(m[1], 16);
        color = `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`;
      }
    }
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(70, (w * h) / 22000));
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
      }));
    }
    function frame() {
      if (visible && !document.hidden) {
        ctx.clearRect(0, 0, w, h);
        for (const p of pts) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
        }
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          ctx.fillStyle = `rgba(${color}, 0.55)`;
          ctx.beginPath(); ctx.arc(a.x, a.y, 1.6, 0, Math.PI * 2); ctx.fill();
          for (let j = i + 1; j < pts.length; j++) {
            const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
            if (d < 140 * 140) {
              ctx.strokeStyle = `rgba(${color}, ${0.22 * (1 - Math.sqrt(d) / 140)})`;
              ctx.lineWidth = 1;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
          }
        }
      }
      requestAnimationFrame(frame);
    }
    readColor(); resize(); frame();
    addEventListener('resize', resize);
    new MutationObserver(readColor).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  }

  /* ── Hero: glow follows the cursor ────────── */
  if (heroBg && finePointer && !reduceMotion) {
    const glow = document.createElement('div');
    glow.className = 'hero-glow';
    heroBg.appendChild(glow);
    let raf = 0;
    hero.addEventListener('mousemove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        glow.style.setProperty('--hx', `${e.clientX - r.left}px`);
        glow.style.setProperty('--hy', `${e.clientY - r.top}px`);
        glow.style.opacity = '1';
        raf = 0;
      });
    });
    hero.addEventListener('mouseleave', () => { glow.style.opacity = '0'; });
  }

  /* ── Cards: spotlight + 3D tilt ───────────── */
  if (finePointer) {
    const spotSel = '.timeline-card, .project-card, .edu-card, .skill-category';
    document.querySelectorAll(spotSel).forEach(card => {
      card.classList.add('spot-card');
      const g = document.createElement('span');
      g.className = 'spot-glow';
      g.setAttribute('aria-hidden', 'true');
      card.prepend(g);
    });

    const tiltSel = '.project-card, .edu-card, .skill-category';
    document.addEventListener('mousemove', (e) => {
      const card = e.target.closest && e.target.closest('.spot-card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
      if (!reduceMotion && card.matches(tiltSel)) {
        const rx = ((y / r.height) - 0.5) * -6;
        const ry = ((x / r.width) - 0.5) * 6;
        card.style.transition = 'transform 0.08s linear';
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
      }
    }, { passive: true });
    document.addEventListener('mouseout', (e) => {
      const card = e.target.closest && e.target.closest('.spot-card');
      if (card && !card.contains(e.relatedTarget)) {
        card.style.transition = '';
        card.style.transform = '';
      }
    });
  }

  /* ── Magnetic buttons ─────────────────────── */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.btn, .nav-btn, .social-link, .social-btn, .theme-toggle').forEach(b => {
      b.addEventListener('mousemove', (e) => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.25;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.35;
        b.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      b.addEventListener('mouseleave', () => { b.style.transform = ''; });
    });
  }


  /* ── Tools marquee (between hero and about) ─ */
  if (hero && typeof CV !== 'undefined' && CV.tools && CV.tools.length) {
    const strip = document.createElement('div');
    strip.className = 'marquee';
    strip.setAttribute('aria-hidden', 'true');
    const row = CV.tools.map(t => `<span>${t.replace(/[<>&]/g, '')}</span>`).join('');
    strip.innerHTML = `<div class="marquee-track">${row}${row}</div>`;
    hero.after(strip);
  }

  /* ── Section titles: blur-in reveal ───────── */
  const heads = document.querySelectorAll('.section-header');
  if (!reduceMotion) {
    const hio = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        hio.unobserve(en.target);
      });
    }, { threshold: 0.3 });
    heads.forEach(h => { h.classList.add('title-reveal'); hio.observe(h); });
  }

  /* ── Timeline line fills as you scroll ────── */
  const timeline = document.querySelector('.timeline');
  function updateTimeline() {
    if (!timeline) return;
    const r = timeline.getBoundingClientRect();
    const filled = Math.min(Math.max(innerHeight * 0.6 - r.top, 0), r.height);
    timeline.style.setProperty('--tl', `${filled}px`);
  }
  if (timeline) {
    addEventListener('scroll', updateTimeline, { passive: true });
    addEventListener('resize', updateTimeline);
    updateTimeline();
  }

  /* ── Floating back-to-top with progress ring ─ */
  const toTop = document.createElement('button');
  toTop.className = 'to-top';
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="bg" cx="24" cy="24" r="21"/><circle class="fg" cx="24" cy="24" r="21"/></svg><i class="fas fa-arrow-up"></i>`;
  document.body.appendChild(toTop);
  const fg = toTop.querySelector('.fg');
  const C = 2 * Math.PI * 21;
  fg.style.strokeDasharray = C;
  function updateToTop() {
    const max = root.scrollHeight - root.clientHeight;
    const p = max > 0 ? root.scrollTop / max : 0;
    fg.style.strokeDashoffset = C * (1 - p);
    toTop.classList.toggle('show', root.scrollTop > 600);
  }
  addEventListener('scroll', updateToTop, { passive: true });
  updateToTop();
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

  /* ── Animated counters ────────────────────── */
  const counters = document.querySelectorAll('.stat-number');
  if (counters.length && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        countUp(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(c => io.observe(c));
  }

  function countUp(node) {
    const m = node.textContent.trim().match(/^(\D*)(\d+)(.*)$/);
    if (!m) return;
    const [, pre, num, post] = m;
    const target = parseInt(num, 10);
    const t0 = performance.now(), dur = 1200;
    (function frame(now) {
      const p = Math.min((now - t0) / dur, 1);
      node.textContent = `${pre}${Math.round(target * (1 - Math.pow(1 - p, 3)))}${post}`;
      if (p < 1) requestAnimationFrame(frame);
    })(t0);
  }

  /* ── Theme switch: circular reveal ────────── */
  const themeBtn  = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  if (themeBtn && document.startViewTransition && !reduceMotion) {
    // Capture phase: runs before the plain handler in script.js, which we then skip.
    themeBtn.addEventListener('click', (e) => {
      e.stopImmediatePropagation();
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      const r = themeBtn.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

      const t = document.startViewTransition(() => {
        localStorage.setItem('theme', next);
        root.setAttribute('data-theme', next);
        themeIcon.className = next === 'light' ? 'fas fa-moon' : 'fas fa-sun';
      });
      t.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 650, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
    }, true);
  }
})();
