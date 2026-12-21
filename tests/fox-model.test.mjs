import test from 'node:test';
import assert from 'node:assert/strict';
import { createFoxModel, FOX_PANELS } from '../src/components/fox-model.js';

test('the fox emblem contains nine independent symmetrical, beveled solids', () => {
  const fox = createFoxModel();
  try {
    assert.equal(fox.group.children.length, 9);
    assert.equal(FOX_PANELS.length, 9);
    for (const face of fox.group.children) {
      const solid = face.children[0];
      solid.geometry.computeBoundingBox();
      const { min, max } = solid.geometry.boundingBox;
      assert.ok(max.z - min.z > 0.1, face.name + ' must have depth');
      for (const coord of [...min.toArray(), ...max.toArray()]) assert.ok(Number.isFinite(coord));
    }
    const left = fox.group.getObjectByName('ear-left');
    const right = fox.group.getObjectByName('ear-right');
    assert.ok(Math.abs(left.position.x + right.position.x) < 0.0001);
    assert.ok(Math.abs(left.position.y - right.position.y) < 0.0001);
  } finally {
    fox.dispose();
  }
});

test('the three brand modes alter the same dimensional facets, not the logo identity', () => {
  const fox = createFoxModel();
  try {
    const ear = fox.group.getObjectByName('ear-left');
    fox.update('neural', 0, 1);
    const homeX = ear.position.x;
    assert.equal(ear.position.z, 0);
    assert.equal(ear.children[2].visible, false);
    fox.update('lattice', 0, 1);
    assert.ok(ear.children[2].visible, 'circuit traces must appear');
    assert.ok(ear.children[1].material.opacity > 0.9);
    fox.update('quantum', 1, 1);
    assert.ok(Math.abs(ear.position.x) > Math.abs(homeX), 'energy mode separates panels');
    assert.ok(ear.position.z > 0);
    assert.ok(ear.children[0].material[0].emissiveIntensity > 0.5);
    fox.update('neural', 0, 1);
    assert.equal(ear.position.x, homeX);
    assert.equal(ear.position.z, 0);
    assert.equal(ear.children[2].visible, false);
  } finally {
    fox.dispose();
  }
});
