/**
 * Detects WebGL availability safely without throwing unhandled errors.
 * @param {HTMLCanvasElement | null} [canvasEl]
 * @returns {{ supported: boolean, reason?: string }}
 */
export function detectWebGLSupport(canvasEl = null) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { supported: false, reason: 'no-dom' };
  }

  try {
    const testCanvas = canvasEl || document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext('experimental-webgl');

    if (!gl) {
      return { supported: false, reason: 'webgl-unavailable' };
    }
    return { supported: true };
  } catch (err) {
    return { supported: false, reason: err?.message || 'webgl-error' };
  }
}

/**
 * Checks whether the user prefers reduced motion.
 * @param {Window | { matchMedia?: Function }} [win]
 * @returns {boolean}
 */
export function prefersReducedMotion(win = typeof window !== 'undefined' ? window : null) {
  if (!win || typeof win.matchMedia !== 'function') return false;
  return Boolean(win.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Pure decision helper: determines whether 3D rendering should initialize.
 * @param {{ webglSupported: boolean, reducedMotion: boolean, userEnabled: boolean }} opts
 * @returns {{ active: boolean, badge: string }}
 */
export function resolveRenderMode({ webglSupported, reducedMotion, userEnabled }) {
  if (!webglSupported) {
    return { active: false, badge: 'MODO: FALLBACK 2D (SEM WEBGL)' };
  }
  if (reducedMotion) {
    return { active: false, badge: 'MODO: FALLBACK 2D (REDUCED MOTION)' };
  }
  if (!userEnabled) {
    return { active: false, badge: 'MODO: FALLBACK 2D (PAUSADO)' };
  }
  return { active: true, badge: 'MODO: WEBGL 3D // 60 FPS' };
}
