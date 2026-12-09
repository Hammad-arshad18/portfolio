(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const is3d = () => root.classList.contains('is-3d');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saved = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ } };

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
  const themeBtn = $('theme');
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
    unlock('night');
  });

  /* All repositories: a filtered list, and a drawer in the 3D drive ---- */
  const repos = $('repos');
  if (repos) {
    const rows = [...repos.querySelectorAll('.repos__list li')];
    const filters = [...repos.querySelectorAll('[data-filter]')];
    for (const btn of filters) {
      btn.addEventListener('click', () => {
        for (const b of filters) b.setAttribute('aria-pressed', String(b === btn));
        for (const li of rows) li.hidden = !!btn.dataset.filter && li.dataset.group !== btn.dataset.filter;
      });
    }
    const openBtn = $('repos-open');
    const closeBtn = $('repos-close');
    const close = () => { repos.classList.remove('is-open'); if (openBtn) openBtn.focus({ preventScroll: true }); };
    if (openBtn) openBtn.addEventListener('click', () => {
      if (!is3d()) { repos.scrollIntoView({ behavior: 'smooth' }); return; }
      repos.classList.add('is-open');
      closeBtn.focus({ preventScroll: true });
    });
    closeBtn.addEventListener('click', close);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && repos.classList.contains('is-open')) close(); });
  }

  /* The headline arrives a word at a time, and the numbers count up ----- */
  const title = document.querySelector('.hero__title');
  if (title && !calm) {
    const text = title.textContent.trim();
    title.setAttribute('aria-label', text);
    title.textContent = '';
    text.split(' ').forEach((word, i) => { // The non-breaking space in "run on" keeps those two together.
      const mask = document.createElement('span'); const inner = document.createElement('span');
      mask.className = 'w'; mask.setAttribute('aria-hidden', 'true'); mask.style.setProperty('--i', i);
      inner.textContent = word; mask.append(inner);
      title.append(mask, ' ');
    });
  }
  const countUp = () => {
    document.querySelectorAll('[data-count]').forEach((el, i) => {
      const [, digits, rest] = /^(\d+)(.*)$/.exec(el.textContent.trim()) || [];
      if (!digits) return;
      const goal = Number(digits); const from = performance.now() + 700 + i * 140; const span = 1300;
      const frame = (now) => {
        const t = Math.min(1, Math.max(0, (now - from) / span));
        el.textContent = Math.round(goal * (1 - (1 - t) ** 3)) + rest;
        if (t < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  };
  let shown = false;
  const reveal = () => {
    if (shown) return;
    shown = true;
    root.classList.add('is-in');
    if (calm) return;
    countUp();
    if (title) setTimeout(() => title.classList.add('is-done'), 2400); // The masks come off, so the title's shadow is not clipped.
  };

  /* A terminal in the hero types a few commands. Each answer is a fact from this page. */
  const termCmd = $('term-cmd'); const termOut = $('term-out');
  if (termCmd && termOut && !calm) {
    const LINES = [
      ['whoami', 'hammad, senior full stack developer, Dubai'],
      ['ls ~/experience', 'white-sea-star  cyber-automotive  +3'],
      ['ls ~/work | wc -l', '12 projects, 55 repositories'],
      ['git push origin main', '25 sites and apps live'],
    ];
    let line = 0;
    const type = (k) => {
      const [cmd, out] = LINES[line];
      termCmd.textContent = cmd.slice(0, k);
      if (k < cmd.length) { setTimeout(type, 38 + Math.random() * 50, k + 1); return; }
      setTimeout(() => { termOut.textContent = out; termOut.classList.remove('is-off'); }, 320);
      setTimeout(() => { termOut.classList.add('is-off'); line = (line + 1) % LINES.length; setTimeout(type, 420, 0); }, 3400);
    };
    setTimeout(() => { termOut.classList.add('is-off'); line = 1; setTimeout(type, 420, 0); }, 4200); // The first line is already in the page.
  }

  /* Each stop's card says where on the road you are, as a path, and how far along. */
  {
    const slug = (t) => t.trim().toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const NAMED = { github: 'github', sites: 'live-sites' };
    const stops = [...document.querySelectorAll('[data-stop]')].filter((el) => el.dataset.section !== 'top' && el.querySelector('.card'));
    stops.forEach((el, i) => {
      const kind = el.dataset.section; const where = el.querySelector('.where'); const head = el.querySelector('h3');
      const leaf = NAMED[el.dataset.stop] || (where ? slug(where.textContent) : head ? slug(head.textContent) : '');
      const p = document.createElement('p'); const path = document.createElement('span'); const count = document.createElement('span');
      p.className = 'card__path'; p.setAttribute('aria-hidden', 'true');
      path.textContent = leaf && !['about', 'tools', 'contact'].includes(kind) ? `~/${kind}/${leaf}` : `~/${kind}`;
      count.textContent = `${String(i + 1).padStart(2, '0')}/${stops.length}`;
      p.append(path, count);
      el.querySelector('.card').prepend(p);
    });
  }

  /* Badges: small rewards for trying the drive. They are kept in this browser. */
  const FEATS = [
    ['drive', 'Hands on the wheel', 'Drive the car yourself.'],
    ['boost', 'Afterburner', 'Use the boost at speed.'],
    ['air', 'Air time', 'Take a ramp and leave the ground.'],
    ['inside', 'Open door', 'Go inside a workplace.'],
    ['tour', 'Site inspector', 'Go inside all five workplaces.'],
    ['port', 'Dock worker', 'Pull up to a stack of containers at the port.'],
    ['stars10', 'Stargazer', 'Collect 10 stars.'],
    ['stars', 'Every last star', 'Collect every star on the map.'],
    ['night', 'Day and night', 'Switch between sunset and night.'],
    ['end', 'End of the road', 'Reach the turning circle at the end.'],
  ];
  const got = new Set(saved('badges', []).filter((id) => FEATS.some((f) => f[0] === id)));
  const roomsSeen = new Set(saved('rooms', []));
  const roomsAll = document.querySelectorAll('.rooms[data-room]').length;
  const featsBox = $('feats'); const featsList = $('feats-list'); const toast = $('toast');
  const drawFeats = () => {
    $('feats-count').textContent = got.size;
    $('feats-all').textContent = FEATS.length;
    $('feats-sum').textContent = `${got.size} of ${FEATS.length} unlocked. They are saved in this browser.`;
    featsList.replaceChildren(...FEATS.map(([id, name, how]) => {
      const li = document.createElement('li'); const b = document.createElement('b'); const span = document.createElement('span');
      b.textContent = name; span.textContent = how;
      li.classList.toggle('is-got', got.has(id));
      li.append(b, span);
      return li;
    }));
  };
  const queue = []; let toasting = false;
  const nextToast = () => {
    const name = queue.shift();
    if (!name) { toasting = false; return; }
    toasting = true;
    const icon = document.createElement('span'); const text = document.createElement('span'); const small = document.createElement('small'); const b = document.createElement('b');
    icon.className = 'toast__icon'; icon.textContent = '★'; icon.setAttribute('aria-hidden', 'true');
    small.textContent = `Badge ${got.size} of ${FEATS.length}`; b.textContent = name;
    text.append(small, b);
    toast.replaceChildren(icon, text);
    toast.classList.add('is-on');
    setTimeout(() => { toast.classList.remove('is-on'); setTimeout(nextToast, 450); }, 3200);
  };
  function unlock(id) {
    const feat = FEATS.find((f) => f[0] === id);
    if (!feat || got.has(id) || !is3d()) return;
    got.add(id);
    save('badges', [...got]);
    drawFeats();
    queue.push(feat[1]);
    if (!toasting) nextToast();
    window.dispatchEvent(new CustomEvent('badge', { detail: id }));
  }
  window.addEventListener('drive', (e) => {
    const { type, value } = e.detail;
    if (type === 'inside') {
      roomsSeen.add(value); save('rooms', [...roomsSeen]);
      unlock('inside');
      if (roomsAll && roomsSeen.size >= roomsAll) unlock('tour');
    } else if (type === 'stars') {
      if (value >= 10) unlock('stars10');
      if (value >= Number($('stars-all').textContent)) unlock('stars');
    } else unlock(type);
  });
  drawFeats();
  $('feats-open').addEventListener('click', () => featsBox.showModal());
  $('feats-close').addEventListener('click', () => featsBox.close());

  /* The menu: jump to any stop, run an action or open a link, from the keyboard ---- */
  const cmd = $('cmd'); const cmdInput = $('cmd-input'); const cmdList = $('cmd-list'); const cmdOpen = $('cmd-open');
  const text = (el, sel) => { const q = el.querySelector(sel); return q ? q.textContent.trim() : ''; };
  const goTo = (el) => {
    if (repos) repos.classList.remove('is-open');
    if (is3d()) window.dispatchEvent(new CustomEvent('goto', { detail: el.dataset.stop }));
    else el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };
  const visit = (url) => window.open(url, '_blank', 'noopener');
  const GROUPS = { top: 'Start', about: 'About', experience: 'Experience', work: 'Work', tools: 'Tools', contact: 'Contact' };
  const entries = () => {
    const list = [];
    for (const el of document.querySelectorAll('[data-stop]')) {
      const kind = el.dataset.section; const role = el.querySelector('.card--role');
      const name = kind === 'top' ? 'The start of the road' : kind === 'about' ? 'About me' : kind === 'contact' ? 'Get in touch' : role ? text(el, '.where') : text(el, 'h2, h3');
      const hint = kind === 'top' ? 'Dubai' : role ? text(el, 'h3') : text(el, '.badge');
      list.push({ group: GROUPS[kind] || 'Stops', name, hint, run: () => goTo(el) });
    }
    const drive = is3d();
    if (drive) {
      list.push({ group: 'Actions', name: currentTheme() === 'dark' ? 'Switch to sunset' : 'Switch to night', hint: 'Scene', run: () => themeBtn.click() });
      list.push({ group: 'Actions', name: $('sound').getAttribute('aria-pressed') === 'true' ? 'Turn the sound off' : 'Turn the sound on', hint: 'Engine and chimes', run: () => $('sound').click() });
      list.push({ group: 'Actions', name: 'See my badges', hint: `${got.size} of ${FEATS.length}`, run: () => featsBox.showModal() });
    }
    list.push({ group: 'Actions', name: 'See all 55 repositories', hint: 'GitHub', run: () => $('repos-open').click() });
    list.push({ group: 'Actions', name: drive ? 'Read the plain version' : 'Drive the 3D version', hint: drive ? 'No 3D' : 'Needs WebGL', run: () => { location.search = drive ? '?flat' : '?drive'; } });
    list.push({ group: 'Links', name: 'Message me on WhatsApp', hint: 'Fastest reply', run: () => visit('https://wa.me/971568687899') });
    list.push({ group: 'Links', name: 'Connect on LinkedIn', hint: 'hammad-arshad18', run: () => visit('https://www.linkedin.com/in/hammad-arshad18/') });
    list.push({ group: 'Links', name: 'Open my GitHub profile', hint: 'Hammad-arshad18', run: () => visit('https://github.com/Hammad-arshad18') });
    return list;
  };
  let all = []; let hits = []; let at = 0;
  const mark = () => {
    cmdList.querySelectorAll('.cmd__item').forEach((b, i) => {
      b.setAttribute('aria-selected', String(i === at));
      if (i === at) { cmdInput.setAttribute('aria-activedescendant', b.id); b.scrollIntoView({ block: 'nearest' }); }
    });
  };
  const draw = () => {
    const words = cmdInput.value.toLowerCase().split(/\s+/).filter(Boolean);
    hits = all.filter((q) => { const hay = `${q.name} ${q.hint} ${q.group}`.toLowerCase(); return words.every((w) => hay.includes(w)); });
    at = 0;
    cmdList.replaceChildren();
    cmdInput.removeAttribute('aria-activedescendant');
    if (!hits.length) {
      const p = document.createElement('p'); p.className = 'cmd__empty'; p.textContent = 'Nothing by that name. Try "Laravel", "chat" or "contact".';
      cmdList.append(p);
      return;
    }
    let group = '';
    hits.forEach((q, i) => {
      if (q.group !== group) { group = q.group; const h = document.createElement('p'); h.className = 'cmd__group'; h.textContent = group; cmdList.append(h); }
      const b = document.createElement('button'); const name = document.createElement('b'); const hint = document.createElement('span');
      b.type = 'button'; b.className = 'cmd__item'; b.id = `cmd-o-${i}`; b.setAttribute('role', 'option'); b.tabIndex = -1;
      name.textContent = q.name; hint.textContent = q.hint;
      b.append(name, hint);
      b.addEventListener('pointermove', () => { if (at !== i) { at = i; mark(); } });
      b.addEventListener('click', () => run(i));
      cmdList.append(b);
    });
    mark();
  };
  const run = (i) => { const q = hits[i]; if (!q) return; cmd.close(); q.run(); };
  const openCmd = () => {
    if (cmd.open) return;
    if (featsBox.open) featsBox.close();
    all = entries();
    cmdInput.value = '';
    cmd.showModal();
    draw();
    cmdList.scrollTop = 0;
    cmdInput.focus();
  };
  cmdInput.addEventListener('input', draw);
  cmdInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (hits.length) { at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; mark(); }
    } else if (e.key === 'Enter') { e.preventDefault(); run(at); }
  });
  $('cmd-form').addEventListener('submit', (e) => e.preventDefault());
  $('cmd-close').addEventListener('click', () => cmd.close());
  for (const box of [cmd, featsBox]) box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // A click on the dimmed page closes it.
  cmdOpen.hidden = false;
  cmdOpen.addEventListener('click', openCmd);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  document.querySelectorAll('[data-cmd-key]').forEach((el) => { el.textContent = mac ? '⌘K' : 'Ctrl K'; });
  window.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey) { e.preventDefault(); if (cmd.open) cmd.close(); else openCmd(); }
    else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); openCmd(); }
  });

  /* The 3D drive ----------------------------------------------------- */
  // Three.js only downloads for visits that get the drive. Everyone else reads the same page as a plain document.
  if (!is3d()) { reveal(); return; }

  const fallBack = (err) => {
    console.error(err);
    root.classList.remove('is-3d', 'is-ready');
    reveal();
  };
  import('./drive.js').then((m) => m.start()).then(reveal).catch(fallBack);
})();
