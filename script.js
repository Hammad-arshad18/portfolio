(() => {
  'use strict';

  const root = document.documentElement;

  /* Dubai clock ------------------------------------------------------ */
  const clocks = document.querySelectorAll('[data-clock]');
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dubai', hour: 'numeric', minute: '2-digit', hour12: true });
  const tick = () => {
    const now = new Date();
    const text = fmt.format(now);
    clocks.forEach((el) => { el.textContent = text; el.dateTime = now.toISOString(); });
  };
  tick();
  setInterval(tick, 15000);

  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* Sunset and night ------------------------------------------------- */
  const themeBtn = document.getElementById('theme');
  // "light" is the sunset scene and "dark" is the night scene.
  const currentTheme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');
  const announce = () => {
    themeBtn.setAttribute('aria-label', currentTheme() === 'dark' ? 'Switch to sunset' : 'Switch to night');
    window.dispatchEvent(new CustomEvent('themechange', { detail: currentTheme() }));
  };
  announce();

  themeBtn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
    announce();
  });

  /* All repositories: a filtered list, and a drawer in the 3D drive ---- */
  const repos = document.getElementById('repos');
  if (repos) {
    const rows = [...repos.querySelectorAll('.repos__list li')];
    const filters = [...repos.querySelectorAll('[data-filter]')];
    for (const btn of filters) {
      btn.addEventListener('click', () => {
        for (const b of filters) b.setAttribute('aria-pressed', String(b === btn));
        for (const li of rows) li.hidden = !!btn.dataset.filter && li.dataset.group !== btn.dataset.filter;
      });
    }
    const openBtn = document.getElementById('repos-open');
    const closeBtn = document.getElementById('repos-close');
    const close = () => { repos.classList.remove('is-open'); if (openBtn) openBtn.focus({ preventScroll: true }); };
    if (openBtn) openBtn.addEventListener('click', () => {
      if (!root.classList.contains('is-3d')) { repos.scrollIntoView({ behavior: 'smooth' }); return; }
      repos.classList.add('is-open');
      closeBtn.focus({ preventScroll: true });
    });
    closeBtn.addEventListener('click', close);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && repos.classList.contains('is-open')) close(); });
  }

  /* The 3D drive ----------------------------------------------------- */
  // Three.js only downloads for visits that get the drive. Everyone else reads the same page as a plain document.
  if (!root.classList.contains('is-3d')) return;

  const fallBack = (err) => {
    console.error(err);
    root.classList.remove('is-3d', 'is-ready');
  };
  import('./drive.js').then((m) => m.start()).catch(fallBack);
})();
