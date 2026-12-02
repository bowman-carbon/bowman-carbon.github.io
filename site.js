(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const TITLES = {why:'為什麼要做碳盤查', trace:'一筆數字的追溯', ask:'用 NotebookLM 問手冊', tracker:'節點追蹤儀表板', bill:'拍照填報電費單'};
  const PREVIEW_RATE = 1.5;

  /* damped smooth scroll */
  let lenis = null;
  if (!reduce && window.Lenis) {
    try {
      lenis = new Lenis({lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true});
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    } catch (e) { lenis = null; }
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      const el = id === '#top' ? document.body : document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(id === '#top' ? 0 : el, {offset: -64, duration: 1.4});
      else el.scrollIntoView({behavior: reduce ? 'auto' : 'smooth'});
    });
  });

  /* ledger lines draw with scroll; nodes light as the line passes */
  const ledgers = [...document.querySelectorAll('.ledger')].map(l => ({
    el: l, fill: l.querySelector('.fill'), stages: [...l.querySelectorAll('.stage')]
  }));
  const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
  const secs = navLinks.map(a => document.querySelector(a.getAttribute('href')));
  const toc = [...document.querySelectorAll('.toc a[href^="#"]')];
  const tocSecs = toc.map(a => document.querySelector(a.getAttribute('href')));
  function onScroll(){
    const vh = innerHeight;
    ledgers.forEach(L => {
      const r = L.el.getBoundingClientRect();
      const p = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.62 - r.top) / r.height));
      if (L.fill) L.fill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
      const edge = r.top + r.height * p;
      L.stages.forEach(s => {
        const d = s.querySelector('.dot'); if (!d) return;
        s.classList.toggle('lit', reduce || d.getBoundingClientRect().top + 10 <= edge);
      });
    });
    let cur = -1;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * 0.4) cur = i; });
    navLinks.forEach((a, i) => a.classList.toggle('on', i === cur));
    let tc = -1;
    tocSecs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * 0.4) tc = i; });
    toc.forEach((a, i) => a.classList.toggle('on', i === tc));
  }
  /* gentle parallax for collage frames and scene images */
  const depthEls = reduce ? [] : [...document.querySelectorAll('[data-depth]')];
  function parallax(){
    const vh = innerHeight;
    depthEls.forEach(el => {
      const host = el.closest('.scene') || el;
      const r = host.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const off = (r.top + r.height / 2 - vh / 2) * -(+el.dataset.depth);
      el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
    });
  }
  const onScrollAll = () => { onScroll(); parallax(); };
  if (lenis) lenis.on('scroll', onScrollAll); else addEventListener('scroll', onScrollAll, {passive: true});
  addEventListener('resize', onScrollAll); onScrollAll();

  /* reveal: only elements below the fold get the lift; everything stays readable */
  const loops = document.querySelectorAll('.loop');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.remove('pre'); io.unobserve(e.target); }
    }), {rootMargin: '0px 0px -8% 0px'});
    document.querySelectorAll('.rv').forEach(el => {
      if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('pre'); io.observe(el); }
    });
    const lio = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('go'); lio.unobserve(e.target); }
    }), {threshold: .4});
    loops.forEach(l => lio.observe(l));

    const fmt = n => n.toLocaleString('en-US');
    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      const el = e.target, end = +el.dataset.count, small = el.querySelector('small');
      const tail = small ? small.outerHTML : ''; const t0 = performance.now(), dur = 1400;
      const tick = t => { const k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
        el.innerHTML = fmt(v) + tail; if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), {threshold: .6});
    document.querySelectorAll('[data-count]').forEach(el => { if (el.getBoundingClientRect().top > innerHeight * .9) cio.observe(el); });
  } else {
    loops.forEach(l => l.classList.add('go'));
  }

  /* hover-to-play previews */
  function load(v){ if (!v.src) { v.src = v.dataset.src; } }
  /* preview plays the whole clip once at 1.5x; leaving or reaching the end shows the poster again */
  function play(sc){ const v = sc.querySelector('video'); if (!v) return; load(v);
    v.loop = false; v.defaultPlaybackRate = PREVIEW_RATE; v.playbackRate = PREVIEW_RATE;
    if (v.ended) { try { v.currentTime = 0; } catch (e) {} }
    v.play().then(() => { v.playbackRate = PREVIEW_RATE; sc.classList.add('playing'); }).catch(() => {}); }
  function stop(sc){ const v = sc.querySelector('video'); if (!v) return; v.pause(); sc.classList.remove('playing'); try { v.currentTime = 0; } catch (e) {} }
  document.querySelectorAll('.screen[data-v] video').forEach(v => v.addEventListener('ended', () => {
    const sc = v.closest('.screen'); sc.classList.remove('playing'); try { v.currentTime = 0; } catch (e) {} }));
  const screens = [...document.querySelectorAll('.screen[data-v]')];
  screens.forEach(sc => {
    if (canHover) {
      sc.addEventListener('pointerenter', () => play(sc));
      sc.addEventListener('pointerleave', () => stop(sc));
      sc.addEventListener('focus', () => play(sc));
      sc.addEventListener('blur', () => stop(sc));
    }
    sc.addEventListener('click', () => openFull(sc.dataset.v));
    sc.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFull(sc.dataset.v); } });
  });
  if (!canHover && !reduce && 'IntersectionObserver' in window) {
    const vio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? play(e.target) : stop(e.target)),
      {rootMargin: '-30% 0px -30% 0px', threshold: 0});
    screens.forEach(sc => vio.observe(sc));
  }

  /* full video and image viewer */
  const dlg = document.getElementById('dlg'), dv = document.getElementById('dlg-video'), di = document.getElementById('dlg-img');
  if (!dlg) return;
  function show(title){
    document.getElementById('dlg-title').textContent = title || '';
    if (lenis) lenis.stop();
    dlg.showModal();
  }
  function openFull(k){
    screens.forEach(stop);
    if (di) di.hidden = true; dv.hidden = false;
    dv.src = 'media/' + k + '-full.mp4';
    dv.defaultPlaybackRate = 1; dv.playbackRate = 1;
    show(TITLES[k]); dv.play().catch(() => {});
  }
  function openImg(src, title){
    if (!di) return;
    dv.hidden = true; di.hidden = false; di.src = src; di.alt = title || '';
    show(title);
  }
  function closeFull(){ dv.pause(); dv.removeAttribute('src'); dv.load(); if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', () => { dv.pause(); if (lenis) lenis.start(); });
  document.getElementById('dlg-close').addEventListener('click', closeFull);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeFull(); });
  document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => openFull(b.dataset.open)));
  document.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => openImg(b.dataset.zoom, b.dataset.title)));
})();
