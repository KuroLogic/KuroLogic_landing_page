import { detectWebGLSupport, prefersReducedMotion } from './utils/webgl.js';
import { initInteractions } from './components/interactions.js';
import { initChrome } from './components/chrome.js';
import { initMotion } from './components/motion.js';
import { initShowcase } from './components/showcase.js';
import { initAgenticBuild } from './components/agentic-build.js';

window.__KURO_APP_MOUNTED__ = true;
const reducedMotion = prefersReducedMotion();
initShowcase({ reducedMotion });
initInteractions();
initChrome({ reducedMotion });
initAgenticBuild({ reducedMotion });
initMotion({ reducedMotion });

const stage = document.getElementById('hero-stage');
const canvas = document.getElementById('kuro-canvas');
const badge = document.getElementById('scene-status-badge');
const coordsEl = document.getElementById('scene-coords');
const hint = document.getElementById('scene-hint');
const toggle = document.getElementById('toggle-3d-btn');
const modeButtons = [...document.querySelectorAll('[data-scene-mode]')];
const webgl = detectWebGLSupport();
let enabled = webgl.supported && !reducedMotion;
let activeMode = 'neural';
let scene = null;
let request = 0;

function renderState(active, message) {
  stage.dataset.renderMode = active ? 'webgl' : 'fallback';
  badge.textContent = message;
  if (hint) hint.textContent = active ? 'Arraste para rotacionar' : 'Visualização 2D';
  canvas.setAttribute('aria-label', active ? 'Raposa 3D da KuroLogic: arraste para rotacionar o emblema' : 'Emblema da raposa KuroLogic em visualização 2D');
  toggle.setAttribute('aria-pressed', String(active));
  toggle.querySelector('.btn-3d-label').textContent = active ? '3D Ativo' : 'Modo 2D';
}

async function setRenderMode() {
  const currentRequest = ++request;
  if (!enabled || !webgl.supported) {
    scene?.dispose();
    scene = null;
    renderState(false, webgl.supported ? 'MODO: 2D' : 'MODO: 2D (SEM WEBGL)');
    return;
  }
  try {
    const { createKuroScene } = await import('./scene3d.js');
    if (!enabled || currentRequest !== request) return;
    scene?.dispose();
    scene = createKuroScene({
      canvas, container: stage,
      onCoords(x, y) {
        if (coordsEl) coordsEl.textContent = `X:${(x * 90).toFixed(1)} // Y:${(y * 90).toFixed(1)}`;
      },
      onContextLost() {
        enabled = false;
        setRenderMode();
      },
    });
    scene.setMode(activeMode);
    renderState(true, 'MODO: WEBGL 3D');
  } catch {
    if (currentRequest !== request) return;
    enabled = false;
    renderState(false, 'MODO: 2D (WEBGL INDISPONÍVEL)');
  }
}

toggle.addEventListener('click', () => {
  enabled = webgl.supported && !enabled;
  setRenderMode();
});
modeButtons.forEach((button) => button.addEventListener('click', () => {
  activeMode = button.dataset.sceneMode;
  stage.dataset.foxMode = activeMode;
  modeButtons.forEach((item) => {
    item.classList.toggle('is-active', item === button);
    item.setAttribute('aria-pressed', String(item === button));
  });
  scene?.setMode(activeMode);
}));
setRenderMode();
