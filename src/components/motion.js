/** Add cinematic details without hijacking scrolling or changing the site's controls. */
export function initMotion({ reducedMotion = false } = {}) {
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion || motionPreference.matches) return;

  const root = document.documentElement;
  root.classList.add('kuro-motion');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const visible = () => !motionPreference.matches && !document.hidden;

  // One-shot section flythrough and clip-path reveals; unobserved content stays visible.
  const sections = Array.from(document.querySelectorAll('main > section > .container'));
  const reveals = Array.from(document.querySelectorAll(
    '.hero-content, .section-header, .arch-copy > .section-title, .contact-info > .section-title'
  ));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        if (visible()) {
          target.classList.add(reveals.includes(target) ? 'kuro-clip-reveal' : 'kuro-page-flythrough');
        }
        observer.unobserve(target);
      }
    }, { threshold: 0.035 });
    [...sections, ...reveals].forEach((item) => observer.observe(item));
  }

  // Genie scroll: lightweight, velocity-dependent bend and squash rather than a
  // synthetic scrolling engine. Only visible section wrappers are transformed.
  let lastScroll = window.scrollY;
  let warp = 0;
  let scrollFrame = 0;
  let previousWarped = [];
  function animateScroll() {
    scrollFrame = 0;
    const nextScroll = window.scrollY;
    const velocity = Math.max(-52, Math.min(52, nextScroll - lastScroll));
    lastScroll = nextScroll;
    warp = visible() ? warp * 0.72 + velocity * 0.28 : 0;
    const amount = Math.abs(warp) < 0.06 ? 0 : warp;
    const onScreen = amount ? sections.filter((section) => {
      const rect = section.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight;
    }) : [];
    previousWarped.filter((section) => !onScreen.includes(section)).forEach((section) => {
      section.classList.remove('kuro-genie-scroll');
      section.style.removeProperty('--kuro-genie-angle');
      section.style.removeProperty('--kuro-genie-squash');
    });
    for (const section of onScreen) {
      section.classList.add('kuro-genie-scroll');
      section.style.setProperty('--kuro-genie-angle', `${amount * 0.025}deg`);
      section.style.setProperty('--kuro-genie-squash', String(1 - Math.abs(amount) * 0.00055));
    }
    previousWarped = onScreen;
    if (amount) scrollFrame = requestAnimationFrame(animateScroll);
  }
  window.addEventListener('scroll', () => {
    if (!scrollFrame && visible()) scrollFrame = requestAnimationFrame(animateScroll);
  }, { passive: true });

  // A fluid cursor companion reveals violet light across nearby surfaces. It is
  // purely decorative, and never replaces the native cursor or pointer target.
  const liquid = document.createElement('div');
  liquid.className = 'kuro-liquid-cursor';
  liquid.setAttribute('aria-hidden', 'true');
  liquid.innerHTML = '<i></i><span></span>';
  document.body.append(liquid);
  const liquidTargets = document.querySelectorAll('.card, .case-visual, .telemetry-panel, .process-card, .stage-frame');
  liquidTargets.forEach((item) => item.classList.add('kuro-liquid-target'));
  const interactive = 'a[href], button:not(:disabled), input, textarea, select, [role="button"]';
  let currentTarget = null;
  let cursorFrame = 0;
  let x = 0, y = 0, cursorX = 0, cursorY = 0;
  let isCursorVisible = false;
  function renderCursor() {
    cursorFrame = 0;
    cursorX += (x - cursorX) * 0.26;
    cursorY += (y - cursorY) * 0.26;
    const dx = x - cursorX;
    const dy = y - cursorY;
    const speed = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    liquid.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) rotate(${angle}deg)`;
    liquid.style.setProperty('--kuro-cursor-stretch', String(1 + Math.min(0.65, speed / 85)));
    if (isCursorVisible && speed > 0.5) cursorFrame = requestAnimationFrame(renderCursor);
  }
  function hideCursor() {
    liquid.classList.remove('is-visible', 'is-interactive');
    currentTarget?.classList.remove('is-liquid-revealed');
    currentTarget = null;
    isCursorVisible = false;
    cancelAnimationFrame(cursorFrame);
    cursorFrame = 0;
  }
  document.addEventListener('pointermove', (event) => {
    if (!visible() || !finePointer.matches || event.pointerType === 'touch') return;
    x = event.clientX;
    y = event.clientY;
    if (!isCursorVisible) {
      cursorX = x;
      cursorY = y;
      isCursorVisible = true;
    }
    liquid.classList.add('is-visible');
    liquid.classList.toggle('is-interactive', Boolean(event.target.closest?.(interactive)));
    const target = event.target.closest?.('.kuro-liquid-target');
    if (currentTarget !== target) {
      currentTarget?.classList.remove('is-liquid-revealed');
      currentTarget = target;
    }
    if (target) {
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--kuro-liquid-x', `${event.clientX - rect.left}px`);
      target.style.setProperty('--kuro-liquid-y', `${event.clientY - rect.top}px`);
      target.classList.add('is-liquid-revealed');
    }
    if (!cursorFrame) cursorFrame = requestAnimationFrame(renderCursor);
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', hideCursor);
  window.addEventListener('blur', hideCursor);
  window.addEventListener('scroll', () => {
    currentTarget?.classList.remove('is-liquid-revealed');
    currentTarget = null;
  }, { passive: true });
  finePointer.addEventListener?.('change', hideCursor);

  // On a click, fragments scatter and fade around the clicked control. Layers
  // are capped and removed after animation, with no persistent DOM clutter.
  const bursts = new Set();
  function disintegrate(x, y) {
    if (bursts.size >= 3) return;
    const burst = document.createElement('div');
    burst.className = 'kuro-particle-burst';
    burst.setAttribute('aria-hidden', 'true');
    burst.style.left = `${x}px`;
    burst.style.top = `${y}px`;
    for (let i = 0; i < 14; i++) {
      const fragment = document.createElement('i');
      const angle = i * (2 * Math.PI / 14) + Math.random() * 0.23;
      const radius = 36 + Math.random() * 56;
      fragment.style.setProperty('--kuro-frag-x', `${Math.cos(angle) * radius}px`);
      fragment.style.setProperty('--kuro-frag-y', `${Math.sin(angle) * radius}px`);
      fragment.style.setProperty('--kuro-frag-rotate', `${90 + i * 34}deg`);
      fragment.style.setProperty('--kuro-frag-size', `${2 + Math.random() * 4}px`);
      fragment.style.setProperty('--kuro-frag-delay', `${i * 3}ms`);
      burst.append(fragment);
    }
    document.body.append(burst);
    bursts.add(burst);
    setTimeout(() => { burst.remove(); bursts.delete(burst); }, 780);
  }

  // The hyperspace tunnel is an animated, transparent edge layer for longer
  // same-page navigations; it never consumes events or delays normal links.
  let tunnel = null;
  let tunnelTimeout;
  function clearTunnel() {
    clearTimeout(tunnelTimeout);
    tunnel?.remove();
    tunnel = null;
  }
  function hyperspace() {
    clearTunnel();
    tunnel = document.createElement('div');
    tunnel.className = 'kuro-hyperspace';
    tunnel.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) {
      const ring = document.createElement('i');
      ring.style.setProperty('--kuro-ring-delay', `${i * 76}ms`);
      tunnel.append(ring);
    }
    document.body.append(tunnel);
    tunnelTimeout = setTimeout(clearTunnel, 980);
  }

  function momentum(target, event) {
    if (typeof target.animate !== 'function') return;
    const rect = target.getBoundingClientRect();
    const px = event.detail ? (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5 : 0;
    const py = event.detail ? (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5 : 0;
    const rx = Math.max(-3, Math.min(3, -py * 6));
    const ry = Math.max(-4, Math.min(4, px * 8));
    const unit = target.matches('.stage-frame') ? 0.5 : 1;
    const frames = [
      { transform: `perspective(800px) scale(${1 - 0.045 * unit}) rotateX(${rx}deg) rotateY(${ry}deg)` },
      { transform: `perspective(800px) scale(${1 + 0.018 * unit}) rotateX(${-rx / 3}deg) rotateY(${-ry / 3}deg)`, offset: 0.42 },
      { transform: 'none' },
    ];
    target.getAnimations?.().filter((animation) => animation.id === 'kuro-object-momentum').forEach((animation) => animation.cancel());
    const animation = target.animate(frames, { duration: 460, easing: 'cubic-bezier(.2,.85,.28,1)' });
    animation.id = 'kuro-object-momentum';
  }

  document.addEventListener('click', (event) => {
    if (!visible() || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const clicked = event.target.closest?.('button:not(:disabled), a[href], #kuro-canvas');
    if (!clicked || clicked.getAttribute('aria-disabled') === 'true' || clicked.matches('.skip-link')) return;
    const rect = clicked.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = event.detail ? event.clientX : rect.left + rect.width / 2;
    const py = event.detail ? event.clientY : rect.top + rect.height / 2;
    // Canvas momentum is owned by the Three.js scene; keep its display surface stable.
    if (!clicked.matches('#kuro-canvas')) momentum(clicked, event);
    disintegrate(px, py);
    const href = clicked.getAttribute('href');
    if (href?.startsWith('#') && href.length > 1) {
      let id;
      try { id = decodeURIComponent(href.slice(1)); } catch { return; }
      const destination = document.getElementById(id);
      const distance = id === 'topo' ? Math.abs(window.scrollY) : Math.abs(destination?.getBoundingClientRect().top ?? 0);
      if (destination && distance > window.innerHeight * 0.7) hyperspace();
    }
  });

  // React if motion preferences change while the page is already open.
  motionPreference.addEventListener?.('change', (event) => {
    root.classList.toggle('kuro-motion', !event.matches);
    if (event.matches) {
      hideCursor();
      clearTunnel();
      bursts.forEach((burst) => burst.remove());
      bursts.clear();
      document.getAnimations?.().filter((animation) => animation.id === 'kuro-object-momentum').forEach((animation) => animation.cancel());
      animateScroll();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hideCursor(); clearTunnel(); }
  });
}
