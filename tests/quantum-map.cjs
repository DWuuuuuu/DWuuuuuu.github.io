// Independent O(n²) adjacency check for the triangulation used in the browser.
// Run with node tests/quantum-map.cjs from the site root.
const assert = require('node:assert/strict');
const qm = require('../quantum-map.js');
const sizes = [64, 256, 1024];

function checkSide(side, fine, n) {
  const width = qm.fineN/n;
  assert.equal(side.value[0], 0);
  assert.equal(side.value[qm.fineN], 0);
  assert.deepEqual(side.low, fine.low);
  assert.deepEqual(side.value, fine.value);
  side.low.forEach((m,i) => {
    assert(m >= 0 && m <= Math.min(side.value[i], side.value[i+1]));
  });
  const minima = Array.from({length:n}, (_,i) =>
    Math.min(...side.low.subarray(i*width, (i+1)*width)));
  const neighbors = Array.from({length:n}, () => new Set());
  for (let i=0; i<n; i++) {
    let interior = Infinity;
    for (let j=i+1; j<n; j++) {
      if (Math.max(minima[i],minima[j]) <= interior) {
        neighbors[i].add(j);
        neighbors[j].add(i);
      }
      interior = Math.min(interior, minima[j]);
    }
  }
  return neighbors;
}

for (let seed=0; seed<22; seed++) {
  const fine = qm.sample(seed, qm.fineN);
  for (const n of sizes) {
    const g = qm.sample(seed, n);
    assert.equal(g.faces.length, 2*n-4);
    const left = checkSide(g.left, fine.left, n);
    const right = checkSide(g.right, fine.right, n);
    for (let i=0; i<n; i++) {
      const expected = new Set([...left[i], ...right[i]]);
      assert.deepEqual(new Set(g.neighbors[i]), expected);
    }
    const distances = qm.distances(g.neighbors, 0);
    assert(distances.every(d => d >= 0));
    if (seed < 3 || seed === 19) {
      assert(qm.layout(g).xyz.every(point => point.every(Number.isFinite)));
    }
  }
}
console.log('Verified 66 maps at three resolutions, including all adjacencies and connectedness.');
