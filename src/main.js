import { detectWebGLSupport, prefersReducedMotion, resolveRenderMode } from './utils/webgl.js';
import { initInteractions } from './components/interactions.js';

window.__KURO_APP_MOUNTED__ = true;

async function bootstrap() {
  const stage = document.getElementById('hero-stage');
  const canvas = document.getElementById('kuro-canvas');
  const badge = document.getElementById('scene-status-badge');
  const coordsEl = document.getElementById('scene-coords');
  const toggleBtn = document.getElementById('toggle-3d-btn');
  const toggleLabel = toggleBtn?.querySelector('.btn-3d-label');
  const modeButtons = Array.from(document.querySelectorAll('[data-scene-mode]'));

  const reducedMotion = prefersReducedMotion();
  const webglCheck = detectWebGLSupport();
  let userEnabled3D = !reducedMotion;
  let activeMode = 'neural';
  let sceneController = null;

  initInteractions({ reducedMotion });

  function updateToggleUI(active) {
    if (!toggleBtn || !toggleLabel) return;
    toggleBtn.setAttribute('aria-pressed', String(active));
    toggleLabel.textContent = active ? '3D Ativo' : 'Modo 2D';
  }

  function activateFallback(reasonText) {
    if (sceneController) {
      sceneController.dispose();
      sceneController = null;
    }
    if (stage) stage.dataset.renderMode = 'fallback';
    if (badge) badge.textContent = reasonText;
    updateToggleUI(false);
  }

  async function mount3DIfAllowed() {
    const decision = resolveRenderMode({
      webglSupported: webglCheck.supported,
      reducedMotion,
      userEnabled: userEnabled3D,
    });

    if (!decision.active || !stage || !canvas) {
      activateFallback(decision.badge);
      return;
    }

    try {
      // Lazy-load Three.js scene chunk so initial paint stays instant
      const { createKuroScene } = await import('./scene3d.js');
      sceneController = createKuroScene({
        canvas,
        container: stage,
        onCoords: (x, y) => {
          if (coordsEl) {
            coordsEl.textContent = `X:${(x * 90).toFixed(1).padStart(5, ' ')} // Y:${(y * 90).toFixed(1).padStart(5, ' ')}`;
          }
        },
        onContextLost: () => {
          userEnabled3D = false;
          activateFallback('MODO: FALLBACK 2D (CONTEXTO WEBGL PERDIDO)');
        },
      });

      sceneController.setMode(activeMode);
      stage.dataset.renderMode = 'webgl';
      if (badge) badge.textContent = decision.badge;
      updateToggleUI(true);
    } catch {
      userEnabled3D = false;
      activateFallback('MODO: FALLBACK 2D (FALHA WEBGL)');
    }
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeMode = btn.dataset.sceneMode || 'neural';
      modeButtons.forEach((item) => {
        const selected = item === btn;
        item.classList.toggle('is-active', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      sceneController?.setMode(activeMode);
    });
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      if (!webglCheck.supported) {
        activateFallback('MODO: FALLBACK 2D (WEBGL INDISPONÍVEL)');
        return;
      }
      userEnabled3D = !userEnabled3D;
      if (userEnabled3D) {
        // Explicit user opt-in overrides reduced-motion initial pause cleanly
        if (reducedMotion) {
          stage.dataset.renderMode = 'fallback';
        }
        mount3DExplicit();
      } else {
        activateFallback('MODO: FALLBACK 2D (PAUSADO)');
      }
    });
  }

  async function mount3DExplicit() {
    if (!webglCheck.supported || !stage || !canvas) return;
    try {
      const { createKuroScene } = await import('./scene3d.js');
      sceneController?.dispose();
      sceneController = createKuroScene({
        canvas,
        container: stage,
        onCoords: (x, y) => {
          if (coordsEl) {
            coordsEl.textContent = `X:${(x * 90).toFixed(1).padStart(5, ' ')} // Y:${(y * 90).toFixed(1).padStart(5, ' ')}`;
          }
        },
        onContextLost: () => {
          userEnabled3D = false;
          activateFallback('MODO: FALLBACK 2D (CONTEXTO WEBGL PERDIDO)');
        },
      });
      sceneController.setMode(activeMode);
      stage.dataset.renderMode = 'webgl';
      if (badge) badge.textContent = 'MODO: WEBGL 3D // 60 FPS';
      updateToggleUI(true);
    } catch {
      userEnabled3D = false;
      activateFallback('MODO: FALLBACK 2D (FALHA WEBGL)');
    }
  }

  await mount3DIfAllowed();
}

bootstrap();
