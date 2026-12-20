(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ---- Smooth scroll: eased wheel scrolling on mouse/trackpad, native everywhere else ---- */
  const fine = matchMedia('(pointer: fine)').matches;
  const smoother = !reduce && fine;
  let target = scrollY, current = scrollY, raf = 0, last = 0;
  const maxY = () => root.scrollHeight - innerHeight;
  const clamp = (v) => Math.max(0, Math.min(maxY(), v));

  function tick(now) {
    const dt = Math.min(64, now - (last || now));
    last = now;
    const k = 1 - Math.pow(1 - 0.11, dt / 16.67);
    current += (target - current) * k;
    if (Math.abs(target - current) < 0.4) current = target;
    scrollTo(0, current);
    raf = current === target ? 0 : requestAnimationFrame(tick);
  }
  function go(y) {
    target = clamp(y);
    if (!raf) { current = scrollY; last = 0; raf = requestAnimationFrame(tick); }
  }
  const stop = () => { cancelAnimationFrame(raf); raf = 0; target = current = scrollY; };

  if (smoother) {
    root.style.scrollBehavior = 'auto';
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
      go((raf ? target : scrollY) + e.deltaY * unit);
    }, { passive: false });
    addEventListener('scroll', () => { if (!raf) target = current = scrollY; }, { passive: true });
    addEventListener('keydown', stop);
    addEventListener('pointerdown', (e) => { if (e.target === root) stop(); });
    addEventListener('resize', () => { target = clamp(target); });
  }

  // In-page links: eased on desktop, native smooth (CSS) on touch.
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const el = id === '#top' ? document.body : document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      const navH = document.getElementById('nav').offsetHeight;
      const y = id === '#top' ? 0 : el.getBoundingClientRect().top + scrollY - navH - 16;
      if (smoother) go(y); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  /* ---- Nav background once scrolled ---- */
  const nav = document.getElementById('nav');
  const heroArt = document.getElementById('heroArt');
  const layers = heroArt ? [...heroArt.querySelectorAll('[data-depth]')] : [];
  let ticking = false;
  function onScroll() {
    nav.classList.toggle('scrolled', scrollY > 8);
    if (!reduce && scrollY < innerHeight * 1.2) {
      layers.forEach((l) => l.style.translate = `0 ${scrollY * parseFloat(l.dataset.depth) * -1}px`);
    }
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---- Reveal on scroll ---- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  /* ---- Tour: the sticky phone follows the chapter in view ---- */
  const chapters = [...document.querySelectorAll('.chapter')];
  const shots = [...document.querySelectorAll('#stageScreen img')];
  const dots = [...document.querySelectorAll('#rail button')];
  const stage = document.getElementById('stage');
  function show(i) {
    chapters.forEach((c, j) => c.classList.toggle('active', j === i));
    shots.forEach((s, j) => s.classList.toggle('on', j === i));
    dots.forEach((d, j) => d.classList.toggle('on', j === i));
    stage.style.setProperty('--halo', chapters[i].dataset.halo);
  }
  const tio = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) show(chapters.indexOf(en.target)); });
  }, { rootMargin: '-45% 0px -45% 0px' });
  chapters.forEach((c) => tio.observe(c));
  show(0);
  dots.forEach((d, i) => d.addEventListener('click', () => {
    const y = chapters[i].getBoundingClientRect().top + scrollY - innerHeight / 2 + chapters[i].offsetHeight / 2;
    smoother ? go(y) : scrollTo({ top: y, behavior: 'smooth' });
  }));

  /* ---- Feature cards: a soft light that follows the pointer ---- */
  document.querySelectorAll('.cell').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`);
      c.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---- Hero chip: count up ---- */
  const counter = document.querySelector('[data-count]');
  if (counter && !reduce) {
    const end = +counter.dataset.count, t0 = performance.now() + 1000, dur = 1400;
    counter.textContent = '0';
    const step = (now) => {
      const p = Math.max(0, Math.min(1, (now - t0) / dur));
      counter.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
})();
