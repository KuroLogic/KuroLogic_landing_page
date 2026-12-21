import * as THREE from 'three';
import { createFoxModel } from './components/fox-model.js';

const MODE_PRESETS = {
  neural: { glow: 0.14, ringOpacity: 0.45, orbitOpacity: 0.14, ringSpeed: 0.45, particles: 0.28, accentHex: 0xa78bfa, secondaryHex: 0x3b6bff },
  lattice: { glow: 0.09, ringOpacity: 0.65, orbitOpacity: 0.3, ringSpeed: 0.8, particles: 0.42, accentHex: 0x9b8bff, secondaryHex: 0x3b6bff },
  quantum: { glow: 0.45, ringOpacity: 0.80, orbitOpacity: 0.78, ringSpeed: 1.45, particles: 0.65, accentHex: 0xb388ff, secondaryHex: 0x3b6bff },
};

/**
 * Initializes the interactive KuroLogic three-dimensional fox emblem.
 * Designed for 60 FPS on desktop & mobile, with auto-pause and full disposal.
 */
export function createKuroScene({ canvas, container, onCoords, onContextLost }) {
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    alpha: true,
    powerPreference: 'high-performance',
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 7.5);

  // Lighting tailored to obsidian + cyan/violet kurologic_ palette
  const ambientLight = new THREE.AmbientLight(0xe4ddff, 0.86);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xe1d9ff, 2.15);
  keyLight.position.set(4, 3.5, 4);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x3b6bff, 8.2, 16);
  rimLight.position.set(-3.5, -2.5, 2.5);
  scene.add(rimLight);

  const coreLight = new THREE.PointLight(0xa78bfa, 3.2, 8);
  coreLight.position.set(0, 0, 1.8);
  scene.add(coreLight);

  const root = new THREE.Group();
  scene.add(root);

  const fox = createFoxModel();
  root.add(fox.group);

  // Procedural soft halo behind the emblem, especially visible in energy mode.
  const glowSize = 64;
  const glowPixels = new Uint8Array(glowSize * glowSize * 4);
  for (let y = 0; y < glowSize; y++) {
    for (let x = 0; x < glowSize; x++) {
      const r = Math.hypot((x + 0.5) / glowSize * 2 - 1, (y + 0.5) / glowSize * 2 - 1);
      const alpha = Math.max(0, 1 - r);
      glowPixels.set([255, 255, 255, Math.round(alpha ** 2.4 * 255)], (y * glowSize + x) * 4);
    }
  }
  const glowTexture = new THREE.DataTexture(glowPixels, glowSize, glowSize);
  glowTexture.needsUpdate = true;
  glowTexture.magFilter = THREE.LinearFilter;
  glowTexture.minFilter = THREE.LinearFilter;
  const glowMat = new THREE.SpriteMaterial({
    map: glowTexture, color: 0x7563ff, opacity: 0.14, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const glow = new THREE.Sprite(glowMat);
  glow.position.z = -0.85;
  glow.scale.set(5.8, 5.8, 1);
  scene.add(glow);

  // A circular halo echoes the original KuroLogic mark; the energy mode
  // brings out its second orbital arc and travelling nodes.
  const ringGeo1 = new THREE.TorusGeometry(2.12, 0.012, 8, isMobile ? 64 : 96);
  const ringMat1 = new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.45, depthWrite: false });
  const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
  ring1.position.z = -0.52;
  ring1.rotation.x = 0.14;
  root.add(ring1);

  const ringGeo2 = new THREE.TorusGeometry(2.24, 0.014, 8, isMobile ? 64 : 96, Math.PI * 1.35);
  const ringMat2 = new THREE.MeshBasicMaterial({ color: 0x3b6bff, transparent: true, opacity: 0.14, depthWrite: false });
  const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
  ring2.position.z = -0.33;
  ring2.rotation.x = Math.PI * 0.28;
  ring2.rotation.z = Math.PI * 0.2;
  root.add(ring2);

  const nodeGeo = new THREE.OctahedronGeometry(0.047, 0);
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.45 });
  const nodePivot = new THREE.Group();
  for (const angle of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) {
    const node = new THREE.Mesh(nodeGeo, nodeMat);
    node.position.set(Math.cos(angle) * 2.12, Math.sin(angle) * 2.12, 0);
    nodePivot.add(node);
  }
  ring1.add(nodePivot);

  // 5. Lightweight spatial particle lattice
  const particleCount = isMobile ? 55 : 110;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const radius = 2.25 + Math.random() * 1.0;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xd8ccff,
    size: isMobile ? 0.026 : 0.023,
    transparent: true,
    opacity: 0.28,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // Interactive state
  let currentMode = 'neural';
  let currentPreset = MODE_PRESETS.neural;
  const targetAccent = new THREE.Color(currentPreset.accentHex);
  const targetSecondary = new THREE.Color(currentPreset.secondaryHex);

  let pointerX = 0;
  let pointerY = 0;
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let clickEnergy = 0;
  let lastDragTime = 0;
  let dragVelX = 0;
  let dragVelY = 0;
  let userRotX = 0;
  let userRotY = 0;

  let rafId = 0;
  let isDisposed = false;
  let isVisible = true;
  let isPageVisible = !document.hidden;
  let lastTime = performance.now();

  function resize() {
    const rect = container.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    pointerX = Math.max(-1, Math.min(1, nx));
    pointerY = Math.max(-1, Math.min(1, ny));

    if (isDragging) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      dragVelY = THREE.MathUtils.clamp(dx * 0.008, -0.22, 0.22);
      dragVelX = THREE.MathUtils.clamp(dy * 0.008, -0.22, 0.22);
      userRotY += dragVelY;
      userRotX += dragVelX;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      lastDragTime = performance.now();
    }

    if (onCoords) {
      onCoords(pointerX, pointerY);
    }
  }

  function onPointerLeave() {
    if (!isDragging) { pointerX = 0; pointerY = 0; onCoords?.(0, 0); }
  }

  function onPointerDown(e) {
    if (!e.isPrimary || e.button !== 0) return;
    isDragging = true;
    lastPointerX = pointerDownX = e.clientX;
    lastPointerY = pointerDownY = e.clientY;
    dragVelX = dragVelY = 0;
    lastDragTime = performance.now();
    canvas.setPointerCapture?.(e.pointerId);
  }

  function onPointerUp(e) {
    if (!isDragging || !e.isPrimary) return;
    isDragging = false;
    const distance = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (e.type === 'pointerup' && distance < 7) {
      // A tap transfers a small angular impulse and scatters the orbital lattice.
      dragVelY = pointerX < 0 ? -0.065 : 0.065;
      dragVelX = -pointerY * 0.05;
      clickEnergy = 1;
    } else if (e.type === 'pointercancel' || performance.now() - lastDragTime > 120) {
      dragVelX = dragVelY = 0;
    }
    if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  }

  function handleContextLost(e) {
    e.preventDefault();
    stopLoop();
    onContextLost?.();
  }

  function handleVisibilityChange() {
    isPageVisible = !document.hidden;
    if (isPageVisible && isVisible && !isDisposed) {
      lastTime = performance.now();
      startLoop();
    } else {
      stopLoop();
    }
  }

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
      if (isVisible && isPageVisible && !isDisposed) {
        lastTime = performance.now();
        startLoop();
      } else {
        stopLoop();
      }
    },
    { threshold: 0.05 }
  );
  intersectionObserver.observe(container);

  canvas.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('webglcontextlost', handleContextLost);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  function animate(now) {
    if (isDisposed || !isVisible || !isPageVisible) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const elapsed = now * 0.001;

    // Inertial damping after drag
    if (!isDragging) {
      const frames = dt * 60;
      const damping = Math.pow(0.94, frames);
      dragVelX *= damping;
      dragVelY *= damping;
      userRotX += dragVelX * frames;
      userRotY += dragVelY * frames;
    }

    // Morph the same dimensional fox through the emblem, circuit and energy states.
    const lerpFactor = Math.min(1, dt * 4.5);
    clickEnergy *= Math.exp(-dt * 4.2);
    fox.update(currentMode, elapsed, lerpFactor, clickEnergy);
    glowMat.opacity = THREE.MathUtils.lerp(glowMat.opacity, currentPreset.glow + clickEnergy * 0.14, lerpFactor);
    ringMat1.opacity = THREE.MathUtils.lerp(ringMat1.opacity, currentPreset.ringOpacity, lerpFactor);
    ringMat2.opacity = THREE.MathUtils.lerp(ringMat2.opacity, currentPreset.orbitOpacity, lerpFactor);
    nodeMat.opacity = THREE.MathUtils.lerp(nodeMat.opacity, currentPreset.ringOpacity, lerpFactor);
    ringMat1.color.lerp(targetAccent, lerpFactor);
    nodeMat.color.lerp(targetAccent, lerpFactor);
    ringMat2.color.lerp(targetSecondary, lerpFactor);
    rimLight.color.lerp(targetSecondary, lerpFactor);

    ring1.rotation.z += dt * 0.24 * currentPreset.ringSpeed;
    ring2.rotation.z -= dt * 0.32 * currentPreset.ringSpeed;
    particles.rotation.y += dt * 0.045;
    particles.scale.setScalar(1 + clickEnergy * 0.24);
    particleMat.opacity = THREE.MathUtils.lerp(particleMat.opacity, currentPreset.particles, lerpFactor);
    coreLight.intensity = 3.2 + clickEnergy * 1.4;

    // Keep the logo recognizable at rest; drag reveals actual thickness and depth.
    root.position.y = Math.sin(elapsed * 1.15) * 0.045;
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, pointerX * 0.19 + userRotY + Math.sin(elapsed * 0.65) * 0.11, 0.08);
    root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, -pointerY * 0.14 + userRotX + Math.sin(elapsed * 0.48) * 0.045, 0.08);

    renderer.render(scene, camera);
  }

  function startLoop() {
    if (!rafId && !isDisposed) {
      rafId = requestAnimationFrame(animate);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  startLoop();

  return {
    setMode(modeName) {
      const preset = MODE_PRESETS[modeName];
      if (!preset) return;
      currentMode = modeName;
      currentPreset = preset;
      targetAccent.setHex(preset.accentHex);
      targetSecondary.setHex(preset.secondaryHex);
    },
    dispose() {
      isDisposed = true;
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      fox.dispose();
      glowMat.dispose();
      glowTexture.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
    },
  };
}
