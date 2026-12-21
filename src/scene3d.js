import * as THREE from 'three';

const MODE_PRESETS = {
  neural: {
    coreScale: 1.0,
    cageScale: 1.24,
    wireOpacity: 0.46,
    ringSpeed: 1.0,
    accentHex: 0xa78bfa,
    secondaryHex: 0x3b6bff,
  },
  lattice: {
    coreScale: 0.82,
    cageScale: 1.42,
    wireOpacity: 0.78,
    ringSpeed: 1.45,
    accentHex: 0x8b6bff,
    secondaryHex: 0x3b6bff,
  },
  quantum: {
    coreScale: 1.12,
    cageScale: 1.32,
    wireOpacity: 0.58,
    ringSpeed: 1.85,
    accentHex: 0x3b6bff,
    secondaryHex: 0xa78bfa,
  },
};

/**
 * Initializes the lightweight interactive kurologic_ 3D core scene.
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
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 5.4);

  // Lighting tailored to obsidian + cyan/violet kurologic_ palette
  const ambientLight = new THREE.AmbientLight(0xe0d8ff, 0.45);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xa78bfa, 2.4);
  keyLight.position.set(4, 3.5, 4);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x3b6bff, 4.4, 16);
  rimLight.position.set(-3.5, -2.5, 2.5);
  scene.add(rimLight);

  const coreLight = new THREE.PointLight(0xa78bfa, 2.6, 8);
  coreLight.position.set(0, 0, 1.8);
  scene.add(coreLight);

  const root = new THREE.Group();
  scene.add(root);

  // 1. Obsidian faceted inner monolith
  const coreGeo = new THREE.IcosahedronGeometry(1.12, 1);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x0b0a24,
    metalness: 0.88,
    roughness: 0.22,
    flatShading: true,
    emissive: 0x120a3a,
    emissiveIntensity: 0.75,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  root.add(coreMesh);

  // 2. Precision geometric wireframe cage
  const cageGeo = new THREE.IcosahedronGeometry(1.38, 1);
  const cageEdges = new THREE.EdgesGeometry(cageGeo);
  const cageMat = new THREE.LineBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.42,
  });
  const cageLines = new THREE.LineSegments(cageEdges, cageMat);
  root.add(cageLines);

  // 3. Dual gyroscopic orbital rings
  const ringGeo1 = new THREE.TorusGeometry(1.92, 0.014, 12, isMobile ? 64 : 96);
  const ringMat1 = new THREE.MeshBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.55,
  });
  const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
  ring1.rotation.x = Math.PI * 0.36;
  ring1.rotation.y = Math.PI * 0.14;
  root.add(ring1);

  const ringGeo2 = new THREE.TorusGeometry(2.22, 0.01, 12, isMobile ? 64 : 96);
  const ringMat2 = new THREE.MeshBasicMaterial({
    color: 0x3b6bff,
    transparent: true,
    opacity: 0.5,
  });
  const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
  ring2.rotation.x = -Math.PI * 0.28;
  ring2.rotation.z = Math.PI * 0.2;
  root.add(ring2);

  // 4. Floating data nodes on orbital perimeter
  const nodeGeo = new THREE.OctahedronGeometry(0.08, 0);
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0xa78bfa });
  const nodePivot = new THREE.Group();
  const nodeAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
  for (const angle of nodeAngles) {
    const node = new THREE.Mesh(nodeGeo, nodeMat);
    node.position.set(Math.cos(angle) * 1.92, Math.sin(angle) * 1.92, 0);
    nodePivot.add(node);
  }
  ring1.add(nodePivot);

  // 5. Lightweight spatial particle lattice
  const particleCount = isMobile ? 90 : 180;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const radius = 2.1 + Math.random() * 1.65;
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
    size: isMobile ? 0.035 : 0.028,
    transparent: true,
    opacity: 0.65,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // Interactive state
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

    // Smoothly interpolate toward active mode preset
    const lerpFactor = Math.min(1, dt * 4.5);
    coreMesh.scale.setScalar(
      THREE.MathUtils.lerp(coreMesh.scale.x, currentPreset.coreScale, lerpFactor)
    );
    cageLines.scale.setScalar(
      THREE.MathUtils.lerp(cageLines.scale.x, currentPreset.cageScale, lerpFactor)
    );
    cageMat.opacity = THREE.MathUtils.lerp(cageMat.opacity, currentPreset.wireOpacity, lerpFactor);
    cageMat.color.lerp(targetAccent, lerpFactor);
    ringMat1.color.lerp(targetAccent, lerpFactor);
    nodeMat.color.lerp(targetAccent, lerpFactor);
    keyLight.color.lerp(targetAccent, lerpFactor);
    ringMat2.color.lerp(targetSecondary, lerpFactor);
    rimLight.color.lerp(targetSecondary, lerpFactor);

    // Core & rings orbital motion
    coreMesh.rotation.y += dt * 0.28 * currentPreset.ringSpeed;
    coreMesh.rotation.x += dt * 0.14 * currentPreset.ringSpeed;
    cageLines.rotation.y -= dt * 0.18 * currentPreset.ringSpeed;
    cageLines.rotation.z += dt * 0.1 * currentPreset.ringSpeed;

    ring1.rotation.z += dt * 0.36 * currentPreset.ringSpeed;
    ring2.rotation.y -= dt * 0.25 * currentPreset.ringSpeed;
    particles.rotation.y += dt * 0.06;
    particles.rotation.x = Math.sin(elapsed * 0.25) * 0.08;
    clickEnergy *= Math.exp(-dt * 4.2);
    particles.scale.setScalar(1 + clickEnergy * 0.58);
    particleMat.opacity = 0.65 - clickEnergy * 0.48;
    coreLight.intensity = 2.6 + clickEnergy * 2.4;

    // Gentle floating breath + pointer parallax + user drag
    root.position.y = Math.sin(elapsed * 1.4) * 0.08;
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, pointerX * 0.42 + userRotY, 0.08);
    root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, -pointerY * 0.32 + userRotX, 0.08);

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
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      coreGeo.dispose();
      coreMat.dispose();
      cageGeo.dispose();
      cageEdges.dispose();
      cageMat.dispose();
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
