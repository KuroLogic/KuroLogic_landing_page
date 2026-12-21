import * as THREE from 'three';

// Facets traced from the supplied KuroLogic emblem, in its original front view.
// Separate beveled solids preserve the dark gaps between the logo's pieces.
const mirror = (points) => points.map(([x, y]) => [200 - x, y]).reverse();
const pair = (name, points, left, right, depth) => [
  { name: `${name}-left`, points, color: left, depth },
  { name: `${name}-right`, points: mirror(points), color: right, depth },
];

export const FOX_PANELS = [
  ...pair('ear', [[56, 31], [85, 60], [85, 89], [56, 61]], 0x2863f5, 0x8246ed, 0.24),
  ...pair('temple', [[53, 75], [65, 84], [65, 98]], 0x2446a8, 0x6138b8, 0.13),
  { name: 'crest', points: [[92, 75], [100, 80], [108, 75], [100, 116]], color: 0x425ef3, depth: 0.21 },
  ...pair('eye', [[70, 90], [90, 112], [72, 105]], 0x8463ff, 0x9c6bf3, 0.17),
  ...pair('jaw', [[62, 106], [90, 122], [99.2, 165], [76, 132]], 0x275bee, 0x6049e5, 0.22),
];

const UNIT = 0.0275;
const lerp = THREE.MathUtils.lerp;

function createPanel(panel) {
  const vertices = panel.points.map(([x, y]) => new THREE.Vector2((x - 100) * UNIT, (98 - y) * UNIT));
  const center = vertices.reduce((sum, point) => sum.add(point), new THREE.Vector2()).multiplyScalar(1 / vertices.length);
  const local = vertices.map((point) => point.clone().sub(center));
  const shape = new THREE.Shape(local);
  const bevel = 0.026;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: panel.depth, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: bevel, bevelThickness: bevel,
  });
  geometry.translate(0, 0, -panel.depth / 2);
  // The sloped faceted fronts catch light at different angles as the emblem rotates.
  const tiltX = center.x < 0 ? 0.19 : center.x > 0 ? -0.19 : 0;
  const tiltY = 0.09;
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, position.getZ(i) + position.getX(i) * tiltX + position.getY(i) * tiltY);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const light = 0.72 + 0.28 * (position.getY(i) - min.y) / Math.max(0.001, max.y - min.y);
    colors.set([light, light, light], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const brandColor = new THREE.Color(panel.color);
  const circuitColor = brandColor.clone().multiplyScalar(0.20);
  const energyColor = brandColor.clone().lerp(new THREE.Color(0xb6a3ff), 0.18);
  const front = new THREE.MeshStandardMaterial({
    color: brandColor, metalness: 0.46, roughness: 0.27, vertexColors: true,
    emissive: brandColor, emissiveIntensity: 0.35,
  });
  const side = new THREE.MeshStandardMaterial({
    color: brandColor.clone().multiplyScalar(0.35), metalness: 0.67, roughness: 0.27, vertexColors: true,
    emissive: brandColor, emissiveIntensity: 0.07,
  });
  const mesh = new THREE.Mesh(geometry, [front, side]);
  const edgeMaterial = new THREE.LineBasicMaterial({
    color: brandColor.clone().lerp(new THREE.Color(0xe3dcff), 0.35), transparent: true,
    opacity: 0.36, depthWrite: false,
  });
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 27), edgeMaterial);

  // Inlaid circuit traces remain inside the silhouette of each facet.
  const traceVertices = [];
  const terminalVertices = [];
  const traceZ = (point) => panel.depth / 2 + bevel + point.x * tiltX + point.y * tiltY + 0.018;
  for (let i = 0; i < local.length; i++) {
    const point = local[i].clone().multiplyScalar(0.74);
    const next = local[(i + 1) % local.length].clone().multiplyScalar(0.74);
    const inner = point.clone().multiplyScalar(0.38);
    traceVertices.push(point.x, point.y, traceZ(point), next.x, next.y, traceZ(next));
    traceVertices.push(point.x, point.y, traceZ(point), inner.x, inner.y, traceZ(inner));
    terminalVertices.push(inner.x, inner.y, traceZ(inner) + 0.008);
  }
  const traceGeometry = new THREE.BufferGeometry();
  traceGeometry.setAttribute('position', new THREE.Float32BufferAttribute(traceVertices, 3));
  const traceMaterial = new THREE.LineBasicMaterial({
    color: brandColor.clone().lerp(new THREE.Color(0xdad6ff), 0.55), transparent: true,
    opacity: 0, depthWrite: false,
  });
  const traces = new THREE.LineSegments(traceGeometry, traceMaterial);
  const terminalGeometry = new THREE.BufferGeometry();
  terminalGeometry.setAttribute('position', new THREE.Float32BufferAttribute(terminalVertices, 3));
  const terminalMaterial = new THREE.PointsMaterial({
    color: brandColor.clone().lerp(new THREE.Color(0xf4f7fb), 0.72), size: 0.028,
    transparent: true, opacity: 0, depthWrite: false,
  });
  const terminals = new THREE.Points(terminalGeometry, terminalMaterial);
  const group = new THREE.Group();
  group.name = panel.name;
  group.position.set(center.x, center.y, 0);
  group.add(mesh, edge, traces, terminals);

  return { group, center, front, side, edge, edgeMaterial, traces, traceMaterial, terminals, terminalMaterial, brandColor, circuitColor, energyColor };
}

/** Create a truly volumetric, individually animated KuroLogic fox emblem. */
export function createFoxModel() {
  const group = new THREE.Group();
  group.name = 'KuroLogic fox';
  const panels = FOX_PANELS.map(createPanel);
  panels.forEach((panel) => group.add(panel.group));

  return {
    group,
    update(mode, elapsed, amount, impulse = 0) {
      const circuit = mode === 'lattice';
      const energy = mode === 'quantum';
      panels.forEach((panel, i) => {
        const spreadX = energy ? 1.14 : circuit ? 1.07 : 1;
        const spreadY = energy ? 1.08 : circuit ? 1.04 : 1;
        const phase = elapsed * 1.8 + i * 0.82;
        const depth = energy ? 0.18 + Math.sin(phase) * 0.16 + (i % 3) * 0.055 : circuit ? 0.035 : 0;
        const part = panel.group;
        part.position.x = lerp(part.position.x, panel.center.x * spreadX, amount);
        part.position.y = lerp(part.position.y, panel.center.y * spreadY, amount);
        part.position.z = lerp(part.position.z, depth, amount);
        part.scale.setScalar(lerp(part.scale.x, energy ? 0.97 : 1, amount));
        part.rotation.y = lerp(part.rotation.y, energy ? Math.sin(phase) * 0.12 : 0, amount);
        part.rotation.x = lerp(part.rotation.x, energy ? Math.cos(phase) * 0.07 : 0, amount);

        panel.front.color.lerp(circuit ? panel.circuitColor : energy ? panel.energyColor : panel.brandColor, amount);
        panel.front.emissiveIntensity = lerp(panel.front.emissiveIntensity, circuit ? 0.075 : energy ? 0.85 + Math.sin(phase) * 0.18 + impulse * 0.35 : 0.35, amount);
        panel.front.metalness = lerp(panel.front.metalness, circuit ? 0.2 : 0.46, amount);
        panel.side.emissiveIntensity = lerp(panel.side.emissiveIntensity, energy ? 0.38 : 0.07, amount);
        panel.edgeMaterial.opacity = lerp(panel.edgeMaterial.opacity, circuit ? 0.96 : energy ? 0.75 : 0.36, amount);
        panel.traceMaterial.opacity = lerp(panel.traceMaterial.opacity, circuit ? 0.90 : energy ? 0.20 : 0, amount);
        panel.traces.visible = panel.traceMaterial.opacity > 0.01;
        panel.terminalMaterial.opacity = lerp(panel.terminalMaterial.opacity, circuit ? 0.95 : energy ? 0.3 + Math.sin(phase) * 0.18 : 0, amount);
        panel.terminals.visible = panel.terminalMaterial.opacity > 0.01;
      });
    },
    dispose() {
      group.traverse((object) => {
        object.geometry?.dispose();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material?.dispose();
      });
    },
  };
}
