// Starlight Voyage — tuning constants for the whole game.
// One place holds every number a designer would tweak: ship physics, fuel,
// the planets worth reaching and what each one yields.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// The star chart is bigger than one screen; the camera follows the ship.
export const WORLD_WIDTH = 4200;
export const WORLD_HEIGHT = 3000;

// Ship physics: thrust, drag and top speed give visible drift.
export const SHIP_THRUST = 260;
export const SHIP_MAX_SPEED = 330;
export const SHIP_DRAG = 0.35;
export const SHIP_RADIUS = 14;

// Fuel: thrust burns it, harvesting a planet refills part of it.
export const FUEL_MAX = 100;
export const FUEL_BURN_PER_SECOND = 7;
export const FUEL_HARVEST_REFILL = 34;

// Hull: an asteroid hit costs hull; at zero the voyage ends.
export const HULL_MAX = 100;
export const ASTEROID_DAMAGE = 12;
export const ASTEROID_HIT_COOLDOWN = 0.9;

// Harvesting: hold E beside a planet until the channel fills.
export const HARVEST_RANGE = 96;
export const HARVEST_SECONDS = 2.2;

// Scanning: click a planet inside this range to read it from afar.
export const SCAN_RANGE = 620;

// How close a click must land to a planet to count as "scan that planet".
export const CLICK_PLANET_RADIUS = 70;

// Victory: discover every planet on the chart.
export const DISCOVERY_TARGET = 7;

// The default chart seed, so every fresh run charts the same system.
export const DEFAULT_SEED = 20261204;

// Planets worth reaching. Home is where the voyage starts; the other seven
// are the discoveries that win the game. Names are original to this game.
export const PLANET_DEFS = [
  { name: '曦光', english: 'Xiguang', kind: 'home', radius: 64, color: '#4fa8e8', land: '#2e7d4f', yield: 0,
    blurb: '母星，出发的地方。蔚蓝的海洋与绿洲。' },
  { name: '翠屿', english: 'Cuiyu', kind: 'jungle', radius: 46, color: '#37c978', land: '#1d7a44', yield: 12,
    blurb: '翡翠般的丛林世界，藤蔓间闪着星尘。' },
  { name: '熔炉', english: 'Ronglu', kind: 'volcanic', radius: 52, color: '#e8632c', land: '#8a2f10', yield: 18,
    blurb: '熔岩河流纵横，矿石在裂缝里发光。' },
  { name: '霜语', english: 'Shuangyu', kind: 'ice', radius: 44, color: '#aee6ff', land: '#5f9ec4', yield: 14,
    blurb: '冰封的寂静世界，冰层下藏着晶体。' },
  { name: '尘环', english: 'Chenhuang', kind: 'desert', radius: 48, color: '#e8b34f', land: '#a5762a', yield: 10,
    blurb: '金色沙海与环形山，风沙埋着旧遗迹。' },
  { name: '碑林', english: 'Beilin', kind: 'ruin', radius: 40, color: '#b48ce8', land: '#5e3f8a', yield: 22,
    blurb: '远古石碑林立的遗迹星，无人知晓建造者。' },
  { name: '云海', english: 'Yunhai', kind: 'gas', radius: 72, color: '#e8a2c8', land: '#b06a94', yield: 16,
    blurb: '粉色的气态巨行星，风暴眼里漂浮着矿尘。' },
  { name: '影月', english: 'Yingyue', kind: 'dark', radius: 38, color: '#8a93a8', land: '#3c4254', yield: 26,
    blurb: '最远的幽暗小行星，星尘水晶最富集。' },
];

// Ancient sites: small, landable, worth a scan even though they hold no yield.
export const RUIN_DEFS = [
  { name: '方碑遗址', english: 'Monolith Site', yield: 6, blurb: '一块发光的黑色方碑，表面刻着星图。' },
  { name: '沉船残骸', english: 'Wreck of the Kestrel', yield: 8, blurb: '一艘古老探索船的残骸，货舱还完好。' },
];
