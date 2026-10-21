// SOUR RIOT · polish layer: scroll-driven background, shrinking header,
// scroll-in reveals and a gradient scroll indicator for touch screens.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- scroll progress → background glow + header size + rail
  const rail = document.createElement('div');
  rail.id = 'rail'; rail.innerHTML = '<i></i>';
  document.body.appendChild(rail);
  const thumb = rail.firstChild;
  let ticking = false, hideT = 0;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const max = Math.max(1, root.scrollHeight - innerHeight);
      const p = Math.min(1, Math.max(0, scrollY / max));
      if (!reduce) root.style.setProperty('--sy', p.toFixed(4));
      document.body.classList.toggle('scrolled', scrollY > 24);
      const h = rail.clientHeight || 1;
      const size = Math.max(36, (innerHeight / root.scrollHeight) * h);
      thumb.style.height = size + 'px';
      thumb.style.top = (p * (h - size)) + 'px';
      rail.classList.add('show');
      clearTimeout(hideT);
      hideT = setTimeout(() => rail.classList.remove('show'), 900);
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  onScroll();

  // ---- reveal items as they enter the screen
  if (reduce || !('IntersectionObserver' in window)) return;
  const SEL = '.v-cards .story, .v-lite .story, .v-stream .story, .topic-card, .veda-card, .tier, .stat, main .panel, .verse';
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });

  function scan(node) {
    const list = node.nodeType === 1 ? [...(node.matches?.(SEL) ? [node] : []), ...node.querySelectorAll(SEL)] : [];
    list.forEach((el, i) => {
      if (el.dataset.rv) return;
      el.dataset.rv = '1';
      el.style.setProperty('--d', Math.min(i % 8, 7) * 45 + 'ms');
      el.classList.add('rv');
      io.observe(el);
    });
  }
  const app = document.getElementById('app') || document.body;
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach(scan))).observe(app, { childList: true, subtree: true });
  scan(app);
})();
