// Starlight Voyage — the star chart itself.
// createWorld builds one seeded system: a home planet, seven planets worth
// reaching, two ancient sites, a starfield, nebulae and an asteroid belt.
// Everything here is plain data, so the logic test can run it in Node.

import { PLANET_DEFS, RUIN_DEFS, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { makeRng } from './random.js';

// Fixed anchor spots keep the planets spread across the chart instead of
// clumping; the seed only jitters them, so every chart reads as a map.
const PLANET_ANCHORS = [
  { x: 0.14, y: 0.78 }, // home
  { x: 0.30, y: 0.30 },
  { x: 0.48, y: 0.72 },
  { x: 0.62, y: 0.26 },
  { x: 0.74, y: 0.62 },
  { x: 0.86, y: 0.30 },
  { x: 0.55, y: 0.50 },
  { x: 0.92, y: 0.82 },
];

const RUIN_ANCHORS = [
  { x: 0.38, y: 0.55 },
  { x: 0.80, y: 0.52 },
];

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(seedText) {
  const rng = makeRng(seedText);

  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({
      x: rng.range(0, WORLD_WIDTH),
      y: rng.range(0, WORLD_HEIGHT),
      size: rng.pick([1, 1, 1, 2, 2, 3]),
      twinkle: rng.range(0, Math.PI * 2),
      depth: rng.range(0.25, 1),
    });
  }

  const nebulae = [];
  const nebulaColors = ['#2a1a5e', '#0e3a4a', '#4a1a3a', '#1a3a2a'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rng.range(0, WORLD_WIDTH),
      y: rng.range(0, WORLD_HEIGHT),
      radius: rng.range(260, 520),
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  const planets = PLANET_DEFS.map((def, i) => {
    const anchor = PLANET_ANCHORS[i];
    return {
      ...def,
      x: anchor.x * WORLD_WIDTH + rng.range(-70, 70),
      y: anchor.y * WORLD_HEIGHT + rng.range(-60, 60),
      discovered: false,
      scanned: false,
      harvested: false,
      // A few surface marks so each planet reads as a place, not a disc.
      spots: Array.from({ length: 5 }, () => ({
        angle: rng.range(0, Math.PI * 2),
        dist: rng.range(0.15, 0.7),
        size: rng.range(0.08, 0.2),
      })),
      ring: def.kind === 'gas' || def.kind === 'desert',
    };
  });

  const ruins = RUIN_DEFS.map((def, i) => {
    const anchor = RUIN_ANCHORS[i];
    return {
      ...def,
      x: anchor.x * WORLD_WIDTH + rng.range(-50, 50),
      y: anchor.y * WORLD_HEIGHT + rng.range(-40, 40),
      discovered: false,
      scanned: false,
      harvested: false,
    };
  });

  // The asteroid belt crosses the middle of the chart: a threat on the way
  // to the far planets, and the hazard screenshot's setting.
  const asteroids = [];
  const beltX = WORLD_WIDTH * 0.68;
  const beltY = WORLD_HEIGHT * 0.45;
  for (let i = 0; i < 110; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const along = rng.range(-520, 520);
    const across = rng.range(-150, 150);
    asteroids.push({
      x: beltX + Math.cos(angle) * 60 + along * 0.9,
      y: beltY + Math.sin(angle) * 40 + across,
      radius: rng.range(7, 22),
      spin: rng.range(-1.2, 1.2),
      angle: rng.range(0, Math.PI * 2),
      driftX: rng.range(-6, 6),
      driftY: rng.range(-6, 6),
      gray: rng.int(110, 170),
    });
  }

  return { seed: String(seedText), stars, nebulae, planets, ruins, asteroids };
}

// The nearest planet within maxDist of a point, or null.
export function nearestPlanet(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const planet of world.planets) {
    const d = distance(x, y, planet.x, planet.y) - planet.radius;
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}

// The nearest ruin within maxDist of a point, or null.
export function nearestRuin(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const ruin of world.ruins) {
    const d = distance(x, y, ruin.x, ruin.y);
    if (d < bestDist) {
      bestDist = d;
      best = ruin;
    }
  }
  return best;
}

// How many discoveries the voyage has made: planets plus ruins.
export function discoveryCount(world) {
  let count = 0;
  for (const planet of world.planets) if (planet.discovered) count++;
  for (const ruin of world.ruins) if (ruin.discovered) count++;
  return count;
}

// Planets left to discover before the voyage is complete.
export function planetsLeft(world) {
  return world.planets.filter((p) => p.kind !== 'home' && !p.discovered).length;
}

// True when every non-home planet has been discovered: the voyage is won.
export function allPlanetsDiscovered(world) {
  return planetsLeft(world) === 0;
}
