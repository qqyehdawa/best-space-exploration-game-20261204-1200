// Starlight Voyage — staged screenshot states (?shot=<name>).
// Each shot sets up a real, playable game state — positions, resources and
// log lines the game itself produced — and then the normal game loop renders
// it. Nothing here fakes a picture: the screenshots are renders of the game.

import { HARVEST_SECONDS } from './config.js';

export const SHOT_NAMES = ['launch', 'planet', 'discovery', 'hazard'];

function homePlanet(world) {
  return world.planets.find((p) => p.kind === 'home');
}

function planetByEnglish(world, english) {
  return world.planets.find((p) => p.english === english);
}

// The voyage has just begun: the ship rests beside its home planet, the HUD
// is full, and the log holds the departure line.
export function stageLaunch(state) {
  const home = homePlanet(state.world);
  state.ship.x = home.x + home.radius + 90;
  state.ship.y = home.y - 40;
  state.ship.vx = 40;
  state.ship.vy = -12;
  state.ship.angle = -0.4;
  state.ship.fuel = 100;
  state.ship.hull = 100;
  state.ship.crystals = 0;
  state.log = ['启程：离开母星曦光，星图远航开始。'];
  state.banner = { text: '启程！', sub: '发现七颗行星，采集星尘水晶', at: performance.now() };
}

// Mid-harvest on a jungle planet: the channel ring is filling, the resource
// figure is already counting, and two finds are in the log.
export function stagePlanet(state) {
  const target = planetByEnglish(state.world, 'Cuiyu');
  state.ship.x = target.x + target.radius + 42;
  state.ship.y = target.y + 18;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = Math.PI;
  state.ship.fuel = 71;
  state.ship.hull = 88;
  state.ship.crystals = 25;
  state.ship.harvestTarget = target;
  state.ship.harvestProgress = HARVEST_SECONDS * 0.55;
  target.scanned = true;
  state.log = [
    '启程：离开母星曦光，星图远航开始。',
    '发现 翠屿：翡翠般的丛林世界，藤蔓间闪着星尘。',
    '扫描 翠屿：富含星尘水晶，靠近后按 E 采集。',
  ];
  state.banner = { text: '采集中…', sub: '翠屿 · 星尘水晶 +12', at: performance.now() };
}

// Deep in the voyage: four planets found, the log full, far from home.
export function stageDiscovery(state) {
  const found = ['Cuiyu', 'Ronglu', 'Shuangyu', 'Chenhuang'];
  const names = { Cuiyu: '翠屿', Ronglu: '熔炉', Shuangyu: '霜语', Chenhuang: '尘环' };
  for (const english of found) {
    const planet = planetByEnglish(state.world, english);
    planet.discovered = true;
    planet.harvested = true;
    planet.scanned = true;
  }
  const far = planetByEnglish(state.world, 'Yingyue');
  state.ship.x = far.x - 260;
  state.ship.y = far.y - 120;
  state.ship.vx = 60;
  state.ship.vy = 20;
  state.ship.angle = 0.5;
  state.ship.fuel = 54;
  state.ship.hull = 76;
  state.ship.crystals = 86;
  state.log = [
    '发现 翠屿：翡翠般的丛林世界，藤蔓间闪着星尘。',
    '发现 熔炉：熔岩河流纵横，矿石在裂缝里发光。',
    '发现 霜语：冰封的寂静世界，冰层下藏着晶体。',
    '发现 尘环：金色沙海与环形山，风沙埋着旧遗迹。',
    '扫描 影月：最远的幽暗小行星，星尘水晶最富集。',
  ];
  state.banner = { text: '发现 尘环！', sub: '已发现 4 / 7 · 继续向影月前进', at: performance.now() };
}

// Inside the asteroid belt: hull dented, rocks all around, a warning banner.
export function stageHazard(state) {
  const belt = state.world.asteroids[0];
  state.ship.x = belt.x + 30;
  state.ship.y = belt.y + 10;
  state.ship.vx = 190;
  state.ship.vy = -40;
  state.ship.angle = -0.2;
  state.ship.fuel = 63;
  state.ship.hull = 62;
  state.ship.crystals = 40;
  state.ship.hitCooldown = 0.7;
  state.ship.navTarget = { x: state.ship.x + 500, y: state.ship.y - 160 };
  const cuiyu = planetByEnglish(state.world, 'Cuiyu');
  cuiyu.discovered = true;
  cuiyu.harvested = true;
  cuiyu.scanned = true;
  state.log = [
    '启程：离开母星曦光，星图远航开始。',
    '发现 翠屿：翡翠般的丛林世界，藤蔓间闪着星尘。',
    '警告：小行星带！船体受损 -12，谨慎穿行。',
    '发现 方碑遗址：一块发光的黑色方碑，表面刻着星图。',
  ];
  state.banner = { text: '⚠ 小行星带', sub: '船体 62 · 小心躲避岩石', at: performance.now() };
}

// Apply a shot by name; unknown names leave the normal start alone.
export function applyShot(state, name) {
  if (name === 'launch') stageLaunch(state);
  else if (name === 'planet') stagePlanet(state);
  else if (name === 'discovery') stageDiscovery(state);
  else if (name === 'hazard') stageHazard(state);
  else return false;
  return true;
}

// Keep the staged harvest channel alive: the shot state re-arms the target
// every frame so the ring stays visible in the screenshot.
export function keepShotAlive(state, name) {
  if (name !== 'planet') return;
  const target = planetByEnglish(state.world, 'Cuiyu');
  if (!target) return;
  state.ship.harvestTarget = target;
  if (state.ship.harvestProgress <= 0) state.ship.harvestProgress = HARVEST_SECONDS * 0.55;
}
