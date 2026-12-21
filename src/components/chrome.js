/** Navbar retrátil e indicação de seção atual. */
export function initChrome({ reducedMotion = false } = {}) {
  const header = document.getElementById('site-header');
  const reveal = document.querySelector('.site-header-reveal');
  const menu = document.getElementById('menu-toggle');
  if (!header || !reveal) return;

  const navLinks = [...header.querySelectorAll('nav a[href^="#"]')];
  const sections = [...new Set(navLinks.map((a) => a.hash))]
    .map((hash) => document.getElementById(hash.slice(1)))
    .filter(Boolean);
  let lastY = Math.max(0, window.scrollY);
  let direction = 0;
  let distance = 0;
  let ticking = false;
  let lastActive = '';

  function setRetracted(retracted) {
    header.classList.toggle('is-retracted', retracted);
    reveal.hidden = !retracted;
  }

  function update() {
    ticking = false;
    const y = Math.max(0, window.scrollY);
    const delta = y - lastY;
    const headerHeight = header.offsetHeight;
    const max = document.documentElement.scrollHeight - window.innerHeight;

    header.classList.toggle('is-scrolled', y > 8);

    // A short deadband prevents the navbar bouncing on the small wheel and
    // touchpad corrections that occur during normal scrolling.
    if (y < headerHeight) {
      setRetracted(false);
      distance = 0;
    } else if (menu?.getAttribute('aria-expanded') === 'true' ||
               header.contains(document.activeElement) && document.activeElement.matches(':focus-visible')) {
      setRetracted(false);
      distance = 0;
    } else if (delta !== 0 && !reducedMotion) {
      const nextDirection = Math.sign(delta);
      if (nextDirection !== direction) {
        direction = nextDirection;
        distance = 0;
      }
      distance += Math.abs(delta);
      if (distance >= (direction > 0 ? 42 : 16)) {
        setRetracted(direction > 0);
        distance = 0;
      }
    }
    lastY = y;

    // Update the active section only when the visible section changes.
    const threshold = headerHeight + 70;
    let active = '';
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= threshold) active = '#' + section.id;
    }
    if (max > 0 && y >= max - 10) active = '#' + sections.at(-1)?.id;
    if (lastActive !== active) {
      navLinks.forEach((link) => {
        if (link.hash === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      lastActive = active;
    }
  }

  function scheduleUpdate() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  reveal.addEventListener('click', () => {
    setRetracted(false);
    header.querySelector('.brand')?.focus({ preventScroll: true });
  });
  header.addEventListener('focusin', () => setRetracted(false));
  // The mobile menu has its own click and Escape logic in initInteractions.
  // Do not add another toggle handler that would open and close it twice.
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('hashchange', scheduleUpdate);
  update();
}
