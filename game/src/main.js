// Starlight Voyage — boot, game loop and state machine.
// Wires the modules together: input, world, ship physics, rendering, sound
// and the ?shot= screenshot states. The loop runs at the display's refresh
// rate with a clamped delta so a slow frame never jumps the physics.

import { CLICK_PLANET_RADIUS, DEFAULT_SEED, DISCOVERY_TARGET, HARVEST_RANGE, SCAN_RANGE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createWorld, discoveryCount, distance, nearestPlanet, nearestRuin } from './world.js';
import { createShip, isStranded, scanTarget, updateShip } from './player.js';
import { consumePressed, createInput } from './input.js';
import { render, updateCamera } from './render.js';
import { applyShot, keepShotAlive } from './shots.js';
import { playDiscovery, playHarvestTick, playScan, playThud, toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') || String(DEFAULT_SEED);
const shotName = params.get('shot') || '';

function newGame() {
  const world = createWorld(seed);
  const home = world.planets.find((p) => p.kind === 'home');
  const ship = createShip(home.x + home.radius + 90, home.y - 40);
  return {
    world,
    ship,
    phase: 'title',
    log: ['启程：离开母星曦光，星图远航开始。'],
    camera: { x: 0, y: 0 },
    banner: null,
    elapsed: 0,
    gameOverReason: null,
    muted: false,
  };
}

let state = newGame();
const input = createInput(canvas);

if (shotName) {
  // A screenshot state skips the title screen and stages a real game state.
  if (applyShot(state, shotName)) {
    state.phase = 'playing';
  }
}

function showBanner(text, sub) {
  state.banner = { text, sub: sub || '', at: performance.now() };
}

function addLog(text) {
  state.log.push(text);
}

// Turn physics events into sound, banners and log lines.
function handleEvents(events) {
  for (const event of events) {
    if (event.type === 'flyby') {
      addLog(`接近 ${event.planet.name}：${event.planet.blurb}`);
    } else if (event.type === 'scanned') {
      playScan();
      addLog(`扫描 ${event.target.name}：${event.target.blurb}`);
    } else if (event.type === 'harvested') {
      playDiscovery();
      const target = event.target;
      addLog(`发现 ${target.name}！采集星尘水晶 +${target.yield}，燃料补充。`);
      showBanner(`发现 ${target.name}！`, `星尘水晶 ${state.ship.crystals} · 已发现 ${discoveryCount(state.world)} / ${DISCOVERY_TARGET + 2}`);
    } else if (event.type === 'asteroid-hit') {
      playThud();
      addLog(`警告：撞上小行星！船体受损 -12，剩余 ${Math.ceil(event.hull)}。`);
      showBanner('⚠ 撞上小行星！', `船体 ${Math.ceil(event.hull)}`);
    } else if (event.type === 'fuel-empty') {
      showBanner('燃料耗尽！', '靠近行星按 E 采集补充燃料');
    } else if (event.type === 'ship-destroyed') {
      state.phase = 'gameover';
      state.gameOverReason = 'hull';
    } else if (event.type === 'voyage-complete') {
      if (state.phase === 'playing') {
        state.phase = 'victory';
        playDiscovery();
      }
    }
  }
}

// A click either scans a planet in range or sets a navigation target.
function handleClick(click) {
  if (state.phase !== 'playing') return;
  unlockAudio();
  const worldX = click.x + state.camera.x;
  const worldY = click.y + state.camera.y;
  input.mouse.worldX = worldX;
  input.mouse.worldY = worldY;

  for (const planet of state.world.planets) {
    if (distance(worldX, worldY, planet.x, planet.y) < planet.radius + CLICK_PLANET_RADIUS) {
      if (distance(state.ship.x, state.ship.y, planet.x, planet.y) - planet.radius <= SCAN_RANGE) {
        const event = scanTarget(state.world, planet);
        if (event) handleEvents([event]);
        else showBanner(`${planet.name}`, planet.blurb);
      } else {
        showBanner(`${planet.name} 太远了`, '飞近一点再扫描（620 以内）');
      }
      return;
    }
  }
  for (const ruin of state.world.ruins) {
    if (distance(worldX, worldY, ruin.x, ruin.y) < 60) {
      if (distance(state.ship.x, state.ship.y, ruin.x, ruin.y) <= SCAN_RANGE) {
        const event = scanTarget(state.world, ruin);
        if (event) handleEvents([event]);
        else showBanner(`${ruin.name}`, ruin.blurb);
      } else {
        showBanner(`${ruin.name} 太远了`, '飞近一点再扫描（620 以内）');
      }
      return;
    }
  }
  state.ship.navTarget = { x: worldX, y: worldY };
}

let lastTime = performance.now();
let harvestTickAt = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  const pressed = consumePressed(input);

  if (pressed.mute) {
    state.muted = toggleMute();
  }
  if (pressed.restart) {
    const keepShot = shotName;
    state = newGame();
    if (keepShot && applyShot(state, keepShot)) state.phase = 'playing';
  }

  if (state.phase === 'title' && (pressed.start || input.click)) {
    unlockAudio();
    state.phase = 'playing';
    input.click = null;
    showBanner('启程！', '发现七颗行星，采集星尘水晶');
  } else if (state.phase === 'playing' && pressed.pause) {
    state.phase = 'paused';
  } else if (state.phase === 'paused' && pressed.pause) {
    state.phase = 'playing';
  }

  if (input.click) {
    const click = input.click;
    input.click = null;
    handleClick(click);
  }

  if (state.phase === 'playing') {
    state.elapsed += dt;
    const events = updateShip(state.ship, state.world, input.keys, dt, []);
    if (state.ship.harvestTarget && state.ship.harvestProgress > 0 && now - harvestTickAt > 300) {
      harvestTickAt = now;
      playHarvestTick();
    }
    handleEvents(events);
    if (state.phase === 'playing' && isStranded(state.ship, state.world)) {
      state.phase = 'gameover';
      state.gameOverReason = 'fuel';
    }
    keepShotAlive(state, shotName);
  }

  updateCamera(state);
  render(ctx, state, input, now);
  requestAnimationFrame(frame);
}

updateCamera(state);
render(ctx, state, input, performance.now());
requestAnimationFrame(frame);
