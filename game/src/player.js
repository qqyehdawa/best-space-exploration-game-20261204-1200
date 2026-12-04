// Starlight Voyage — the ship: thrust, drift, fuel, hull and harvest.
// Pure logic, no drawing and no DOM, so the logic test can run it in Node.
// updateShip returns a list of events the game loop turns into sound,
// banners and log lines.

import {
  ASTEROID_DAMAGE,
  ASTEROID_HIT_COOLDOWN,
  FUEL_BURN_PER_SECOND,
  FUEL_HARVEST_REFILL,
  FUEL_MAX,
  HARVEST_RANGE,
  HARVEST_SECONDS,
  HULL_MAX,
  SHIP_DRAG,
  SHIP_MAX_SPEED,
  SHIP_RADIUS,
  SHIP_THRUST,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './config.js';
import { allPlanetsDiscovered, distance, nearestPlanet, nearestRuin } from './world.js';

export function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    crystals: 0,
    // Harvest channel: 0 when idle, rising to HARVEST_SECONDS while E holds.
    harvestProgress: 0,
    harvestTarget: null,
    hitCooldown: 0,
    thrusting: false,
    // Mouse navigation target, or null.
    navTarget: null,
  };
}

// One physics step. `keys` holds booleans: up/down/left/right/harvest.
// `events` collects what happened this step for the loop to announce.
export function updateShip(ship, world, keys, dt, events) {
  let ax = 0;
  let ay = 0;
  if (keys.up) ay -= 1;
  if (keys.down) ay += 1;
  if (keys.left) ax -= 1;
  if (keys.right) ax += 1;

  // Mouse navigation: gentle thrust toward the clicked point.
  if (!ax && !ay && ship.navTarget) {
    const dx = ship.navTarget.x - ship.x;
    const dy = ship.navTarget.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 24) {
      ship.navTarget = null;
    } else {
      ax = dx / d;
      ay = dy / d;
    }
  }

  const thrusting = (ax !== 0 || ay !== 0) && ship.fuel > 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * SHIP_THRUST * dt;
    ship.vy += (ay / len) * SHIP_THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_PER_SECOND * dt);
    if (ship.fuel <= 0) events.push({ type: 'fuel-empty' });
  }

  // Drag keeps the drift visible but bounded; speed is capped.
  ship.vx *= Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vy *= Math.max(0, 1 - SHIP_DRAG * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The chart has edges: bounce softly instead of leaving the map.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_WIDTH - 40) { ship.x = WORLD_WIDTH - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_HEIGHT - 40) { ship.y = WORLD_HEIGHT - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Face the direction of travel once moving.
  if (speed > 24) ship.angle = Math.atan2(ship.vy, ship.vx);

  // Asteroid hits cost hull, with a short cooldown so one rock is one hit.
  if (ship.hitCooldown > 0) ship.hitCooldown -= dt;
  for (const rock of world.asteroids) {
    if (ship.hitCooldown <= 0 && distance(ship.x, ship.y, rock.x, rock.y) < SHIP_RADIUS + rock.radius) {
      ship.hull = Math.max(0, ship.hull - ASTEROID_DAMAGE);
      ship.hitCooldown = ASTEROID_HIT_COOLDOWN;
      // Shove the ship away from the rock it hit.
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const d = Math.hypot(dx, dy) || 1;
      ship.vx += (dx / d) * 160;
      ship.vy += (dy / d) * 160;
      events.push({ type: 'asteroid-hit', hull: ship.hull });
      if (ship.hull <= 0) events.push({ type: 'ship-destroyed' });
      break;
    }
  }

  // Harvesting: hold E beside a planet or ruin until the channel fills.
  updateHarvest(ship, world, keys.harvest, dt, events);

  // Arriving close to an undiscovered planet marks the flyby in the log.
  const near = nearestPlanet(world, ship.x, ship.y, 130);
  if (near && !near.discovered && near.kind !== 'home' && !near.flybyNoted) {
    near.flybyNoted = true;
    events.push({ type: 'flyby', planet: near });
  }

  // Victory the moment the last planet is discovered.
  if (allPlanetsDiscovered(world)) events.push({ type: 'voyage-complete' });
  return events;
}

function updateHarvest(ship, world, harvestKey, dt, events) {
  const planet = nearestPlanet(world, ship.x, ship.y, HARVEST_RANGE);
  const ruin = planet ? null : nearestRuin(world, ship.x, ship.y, HARVEST_RANGE);
  const target = planet || ruin;

  if (!target || target.harvested) {
    ship.harvestProgress = 0;
    ship.harvestTarget = null;
    return;
  }

  ship.harvestTarget = target;
  if (!harvestKey) {
    // Releasing E pauses the channel instead of resetting it.
    return;
  }

  ship.harvestProgress += dt;
  if (ship.harvestProgress >= HARVEST_SECONDS) {
    ship.harvestProgress = 0;
    ship.harvestTarget = null;
    target.harvested = true;
    target.discovered = true;
    ship.crystals += target.yield;
    ship.fuel = Math.min(FUEL_MAX, ship.fuel + FUEL_HARVEST_REFILL);
    events.push({ type: 'harvested', target, crystals: ship.crystals });
  }
}

// Scan a planet from afar: reveals its blurb and logs the find.
export function scanTarget(world, target) {
  if (!target || target.scanned) return null;
  target.scanned = true;
  return { type: 'scanned', target };
}

// The ship is stranded when it has no fuel and nothing in reach to harvest.
export function isStranded(ship, world) {
  if (ship.fuel > 0) return false;
  const planet = nearestPlanet(world, ship.x, ship.y, HARVEST_RANGE);
  const ruin = nearestRuin(world, ship.x, ship.y, HARVEST_RANGE);
  return !(planet && !planet.harvested) && !(ruin && !ruin.harvested);
}
