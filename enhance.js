'use strict';
/**
 * enhance.js — modern UI extras, loaded after script.js.
 *  1. Scroll progress bar
 *  2. Cursor-follow glow in the hero + spotlight on cards
 *  3. Animated stat counters
 *  4. Command palette (Ctrl/Cmd+K or "/") with search over the whole CV
 * Everything is optional: if this file fails, the site still works.
 */
(function () {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer  = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ── 1. Scroll progress ───────────────────── */
  const bar = document.createElement('div');
  bar.id = 'scroll-progress';
  document.body.prepend(bar);

  function updateProgress() {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    bar.style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`;
  }
  addEventListener('scroll', updateProgress, { passive: true });
  addEventListener('resize', updateProgress);
  updateProgress();

  /* ── 2a. Hero glow follows the cursor ─────── */
  const hero = document.getElementById('hero');
  if (hero && finePointer && !reduceMotion) {
    const glow = document.createElement('div');
    glow.className = 'hero-glow';
    hero.querySelector('.hero-bg').appendChild(glow);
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

  /* ── 2b. Spotlight on cards ───────────────── */
  if (finePointer) {
    const cards = document.querySelectorAll('.timeline-card, .project-card, .edu-card');
    cards.forEach(card => {
      card.classList.add('spot-card');
      const g = document.createElement('span');
      g.className = 'spot-glow';
      g.setAttribute('aria-hidden', 'true');
      card.prepend(g);
    });
    document.addEventListener('mousemove', (e) => {
      const card = e.target.closest && e.target.closest('.spot-card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  /* ── 3. Animated counters ─────────────────── */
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
      const eased = 1 - Math.pow(1 - p, 3);
      node.textContent = `${pre}${Math.round(target * eased)}${post}`;
      if (p < 1) requestAnimationFrame(frame);
    })(t0);
  }

  /* ── 4. Command palette ───────────────────── */
  if (typeof CV === 'undefined') return;

  const SECTIONS = [
    ['about',      'About',      'user'],
    ['experience', 'Experience', 'briefcase'],
    ['skills',     'Skills',     'code'],
    ['education',  'Education',  'graduation-cap'],
    ['projects',   'Projects',   'folder-open'],
    ['contact',    'Contact',    'envelope'],
  ];

  function goTo(id) {
    const t = document.getElementById(id);
    if (t) t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  // Build the searchable index once, straight from data.js
  const items = [];
  SECTIONS.forEach(([id, label, ic]) => {
    items.push({ group: 'Go to', label, icon: ic, hay: label.toLowerCase(), run: () => goTo(id) });
  });
  items.push({
    group: 'Actions', label: 'Toggle light / dark mode', icon: 'circle-half-stroke',
    hay: 'toggle theme dark light mode', run: () => document.getElementById('theme-toggle').click(),
  });
  items.push({
    group: 'Actions', label: `Email ${CV.email}`, icon: 'envelope',
    hay: 'email mail contact write', run: () => { location.href = `mailto:${CV.email}`; },
  });
  Object.entries(CV.social || {}).forEach(([key, url]) => {
    if (!url) return;
    const names = { linkedin: 'LinkedIn', xing: 'XING', github: 'GitHub', twitter: 'Twitter' };
    items.push({
      group: 'Actions', label: `Open ${names[key] || key}`, icon: 'arrow-up-right-from-square',
      hay: `${key} ${names[key] || ''} social profile`.toLowerCase(),
      run: () => window.open(url, '_blank', 'noopener'),
    });
  });
  (CV.experience || []).forEach(j => items.push({
    group: 'Experience', label: `${j.role} — ${j.company}`, icon: 'briefcase',
    sub: j.period, hay: [j.role, j.company, j.period, ...(j.bullets || []), ...(j.tags || [])].join(' ').toLowerCase(),
    run: () => goTo('experience'),
  }));
  [...(CV.technicalSkills || []), ...(CV.softSkills || [])].forEach(s => items.push({
    group: 'Skills', label: s.name, icon: 'code', sub: `${s.level}%`, hay: s.name.toLowerCase(), run: () => goTo('skills'),
  }));
  (CV.tools || []).forEach(t => items.push({
    group: 'Skills', label: t, icon: 'wrench', hay: t.toLowerCase(), run: () => goTo('skills'),
  }));
  (CV.education || []).forEach(e => items.push({
    group: 'Education', label: e.title, icon: 'graduation-cap', sub: e.institution,
    hay: [e.title, e.institution, e.type, e.description].join(' ').toLowerCase(), run: () => goTo('education'),
  }));
  (CV.projects || []).forEach(p => items.push({
    group: 'Projects', label: p.title, icon: 'folder-open',
    hay: [p.title, p.description, ...(p.tags || [])].join(' ').toLowerCase(), run: () => goTo('projects'),
  }));

  function search(q) {
    q = q.trim().toLowerCase();
    if (!q) return items.filter(i => i.group === 'Go to' || i.group === 'Actions').slice(0, 9);
    const words = q.split(/\s+/);
    return items
      .filter(i => words.every(w => i.hay.includes(w)))
      .map(i => ({ i, score: i.label.toLowerCase().includes(q) ? 0 : 1 }))
      .sort((a, b) => a.score - b.score)
      .map(x => x.i)
      .slice(0, 9);
  }

  // DOM
  const overlay = document.createElement('div');
  overlay.className = 'cmdk-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="cmdk" role="dialog" aria-modal="true" aria-label="Quick search">
      <div class="cmdk-input-wrap">
        <i class="fas fa-search"></i>
        <input class="cmdk-input" type="text" placeholder="Search my CV — try “SAP”, “Python”, “team”…"
               autocomplete="off" spellcheck="false" aria-label="Search" />
        <kbd>Esc</kbd>
      </div>
      <ul class="cmdk-list" role="listbox"></ul>
      <div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>Enter</kbd> open</span></div>
    </div>`;
  document.body.appendChild(overlay);

  const input = overlay.querySelector('.cmdk-input');
  const list  = overlay.querySelector('.cmdk-list');
  let results = [], active = 0, lastFocus = null;

  function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

  function render() {
    results = search(input.value);
    active = Math.min(active, Math.max(results.length - 1, 0));
    if (!results.length) {
      list.innerHTML = '<li class="cmdk-empty">No matches — try another keyword.</li>';
      return;
    }
    let html = '', group = '';
    results.forEach((r, idx) => {
      if (r.group !== group) { group = r.group; html += `<li class="cmdk-group" role="presentation">${esc(group)}</li>`; }
      html += `<li class="cmdk-item${idx === active ? ' active' : ''}" role="option" data-i="${idx}" aria-selected="${idx === active}">
        <i class="fas fa-${r.icon}"></i><span class="cmdk-label">${esc(r.label)}</span>${r.sub ? `<span class="cmdk-sub">${esc(r.sub)}</span>` : ''}</li>`;
    });
    list.innerHTML = html;
    const a = list.querySelector('.cmdk-item.active');
    if (a) a.scrollIntoView({ block: 'nearest' });
  }

  function open() {
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    input.value = ''; active = 0; render();
    input.focus();
  }
  function close() {
    overlay.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function choose(idx) {
    const r = results[idx];
    if (!r) return;
    close();
    setTimeout(r.run, 60);
  }

  input.addEventListener('input', () => { active = 0; render(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % Math.max(results.length, 1); render(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + results.length) % Math.max(results.length, 1); render(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
  });
  list.addEventListener('click', (e) => {
    const li = e.target.closest('.cmdk-item');
    if (li) choose(Number(li.dataset.i));
  });
  list.addEventListener('mousemove', (e) => {
    const li = e.target.closest('.cmdk-item');
    if (li && Number(li.dataset.i) !== active) {
      list.querySelector('.cmdk-item.active')?.classList.remove('active');
      active = Number(li.dataset.i);
      li.classList.add('active');
    }
  });
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });

  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      overlay.hidden ? open() : close();
    } else if (e.key === '/' && !typing && overlay.hidden) {
      e.preventDefault(); open();
    } else if (e.key === 'Escape' && !overlay.hidden) {
      close();
    }
  });

  const btn = document.getElementById('cmdk-btn');
  if (btn) btn.addEventListener('click', open);
})();
