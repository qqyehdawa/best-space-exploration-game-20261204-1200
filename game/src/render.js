// Starlight Voyage — everything the player sees.
// All drawing lives here: the starfield, planets, ship, HUD with its
// resource figure, the discovery log, the minimap, and the title, victory
// and game-over screens. No game logic lives here, only presentation.

import { DISCOVERY_TARGET, HARVEST_SECONDS, VIEW_HEIGHT, VIEW_WIDTH, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { discoveryCount } from './world.js';

const FONT = '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';

// Keep the camera centred on the ship, clamped inside the chart.
export function updateCamera(state) {
  const cam = state.camera;
  cam.x = Math.max(0, Math.min(WORLD_WIDTH - VIEW_WIDTH, state.ship.x - VIEW_WIDTH / 2));
  cam.y = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, state.ship.y - VIEW_HEIGHT / 2));
}

export function render(ctx, state, input, now) {
  const { world, ship, camera } = state;
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Deep space.
  const space = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  space.addColorStop(0, '#050914');
  space.addColorStop(0.6, '#0a1030');
  space.addColorStop(1, '#12082a');
  ctx.fillStyle = space;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  drawNebulae(ctx, world, camera);
  drawStars(ctx, world, camera, now);
  drawRuins(ctx, world, camera);
  drawPlanets(ctx, world, camera, now, state);
  drawAsteroids(ctx, world, camera, now);
  drawNavLine(ctx, ship, camera);
  drawShip(ctx, ship, camera, now);
  drawHarvestRing(ctx, ship, camera);

  drawHud(ctx, state);
  drawLog(ctx, state);
  drawMinimap(ctx, state);
  drawBanner(ctx, state, now);

  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'paused') drawPaused(ctx);
  if (state.phase === 'victory') drawVictory(ctx, state);
  if (state.phase === 'gameover') drawGameOver(ctx, state);
}

function toScreen(camera, x, y) {
  return { x: x - camera.x, y: y - camera.y };
}

function drawNebulae(ctx, world, camera) {
  for (const nebula of world.nebulae) {
    const p = toScreen(camera, nebula.x, nebula.y);
    if (p.x < -nebula.radius || p.x > VIEW_WIDTH + nebula.radius) continue;
    if (p.y < -nebula.radius || p.y > VIEW_HEIGHT + nebula.radius) continue;
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, nebula.radius);
    grad.addColorStop(0, nebula.color + '55');
    grad.addColorStop(1, nebula.color + '00');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, nebula.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, world, camera, now) {
  for (const star of world.stars) {
    // Nearer stars scroll faster: a little parallax depth.
    const px = star.x - camera.x * star.depth;
    const py = star.y - camera.y * star.depth;
    const wrappedX = ((px % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;
    const wrappedY = ((py % WORLD_HEIGHT) + WORLD_HEIGHT) % WORLD_HEIGHT;
    if (wrappedX > VIEW_WIDTH || wrappedY > VIEW_HEIGHT) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(now / 700 + star.twinkle);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#dfeaff';
    ctx.fillRect(wrappedX, wrappedY, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawPlanets(ctx, world, camera, now, state) {
  for (const planet of world.planets) {
    const p = toScreen(camera, planet.x, planet.y);
    if (p.x < -planet.radius - 90 || p.x > VIEW_WIDTH + planet.radius + 90) continue;
    if (p.y < -planet.radius - 90 || p.y > VIEW_HEIGHT + planet.radius + 90) continue;

    if (planet.ring) drawRing(ctx, p, planet.radius);

    // Body with a light side and a dark side.
    const body = ctx.createRadialGradient(
      p.x - planet.radius * 0.35, p.y - planet.radius * 0.35, planet.radius * 0.1,
      p.x, p.y, planet.radius,
    );
    body.addColorStop(0, planet.color);
    body.addColorStop(0.75, planet.land);
    body.addColorStop(1, '#0a0a18');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, planet.radius, 0, Math.PI * 2);
    ctx.fill();

    // Surface marks.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (const spot of planet.spots) {
      const sx = p.x + Math.cos(spot.angle) * spot.dist * planet.radius;
      const sy = p.y + Math.sin(spot.angle) * spot.dist * planet.radius;
      ctx.beginPath();
      ctx.arc(sx, sy, spot.size * planet.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // A soft atmosphere rim.
    ctx.strokeStyle = planet.color + '88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, planet.radius + 1.5, 0, Math.PI * 2);
    ctx.stroke();

    // Name tag: every planet reads as a place.
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = planet.discovered ? '#ffd76a' : '#cfe0ff';
    ctx.fillText(`${planet.name} · ${planet.english}`, p.x, p.y - planet.radius - 14);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = '#9fb4d8';
    const tag = planet.discovered ? '已发现 ✓' : planet.scanned ? '已扫描 · 按 E 采集' : '未探索';
    ctx.fillText(tag, p.x, p.y + planet.radius + 20);

    // Pulsing marker on undiscovered planets so the map invites going further.
    if (!planet.discovered && planet.kind !== 'home') {
      const pulse = 1 + 0.12 * Math.sin(now / 350);
      ctx.strokeStyle = 'rgba(255,215,106,0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (planet.radius + 10) * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawRing(ctx, p, radius) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-0.35);
  ctx.strokeStyle = 'rgba(220,200,160,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.6, radius * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawRuins(ctx, world, camera) {
  for (const ruin of world.ruins) {
    const p = toScreen(camera, ruin.x, ruin.y);
    if (p.x < -60 || p.x > VIEW_WIDTH + 60 || p.y < -60 || p.y > VIEW_HEIGHT + 60) continue;
    ctx.fillStyle = ruin.discovered ? '#ffd76a' : '#b48ce8';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 16);
    ctx.lineTo(p.x + 12, p.y + 10);
    ctx.lineTo(p.x - 12, p.y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d8c8ff';
    ctx.fillText(ruin.name, p.x, p.y - 24);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText(ruin.discovered ? '已发现 ✓' : '古代遗址 · 可采集', p.x, p.y + 28);
  }
}

function drawAsteroids(ctx, world, camera, now) {
  for (const rock of world.asteroids) {
    const p = toScreen(camera, rock.x, rock.y);
    if (p.x < -40 || p.x > VIEW_WIDTH + 40 || p.y < -40 || p.y > VIEW_HEIGHT + 40) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rock.angle + (now / 1000) * rock.spin * 0.2);
    ctx.fillStyle = `rgb(${rock.gray},${rock.gray},${rock.gray + 12})`;
    ctx.beginPath();
    const points = 8;
    for (let i = 0; i < points; i++) {
      const a = (i / points) * Math.PI * 2;
      const r = rock.radius * (0.78 + 0.22 * Math.sin(a * 3 + rock.angle));
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

function drawNavLine(ctx, ship, camera) {
  if (!ship.navTarget) return;
  const from = toScreen(camera, ship.x, ship.y);
  const to = toScreen(camera, ship.navTarget.x, ship.navTarget.y);
  ctx.strokeStyle = 'rgba(120,200,255,0.6)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#78c8ff';
  ctx.beginPath();
  ctx.arc(to.x, to.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawShip(ctx, ship, camera, now) {
  const p = toScreen(camera, ship.x, ship.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flicker = 14 + 6 * Math.sin(now / 40);
    const flame = ctx.createLinearGradient(0, 10, 0, 10 + flicker + 12);
    flame.addColorStop(0, '#ffd76a');
    flame.addColorStop(1, 'rgba(232,99,44,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flicker + 12);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }

  // The ship: a white dart with a cyan canopy and amber wings.
  ctx.fillStyle = '#f2f5ff';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(9, 12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-9, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8632c';
  ctx.beginPath();
  ctx.moveTo(-9, 12);
  ctx.lineTo(-16, 16);
  ctx.lineTo(-9, 6);
  ctx.closePath();
  ctx.moveTo(9, 12);
  ctx.lineTo(16, 16);
  ctx.lineTo(9, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#37c8e8';
  ctx.beginPath();
  ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // A soft shield ring flashes after an asteroid hit.
  if (ship.hitCooldown > 0.45) {
    ctx.strokeStyle = `rgba(232,99,44,${ship.hitCooldown})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHarvestRing(ctx, ship, camera) {
  if (!ship.harvestTarget || ship.harvestProgress <= 0) return;
  const p = toScreen(camera, ship.x, ship.y);
  const frac = ship.harvestProgress / HARVEST_SECONDS;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 30, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('采集中…', p.x, p.y - 40);
}

// ---- HUD ----

function drawHud(ctx, state) {
  const { ship, world } = state;
  ctx.fillStyle = 'rgba(5,10,24,0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, 56);

  ctx.textAlign = 'left';
  ctx.font = `700 20px ${FONT}`;
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`◆ 星尘水晶 ${ship.crystals}`, 18, 36);

  drawBar(ctx, 250, 18, 170, 20, ship.fuel / 100, '#37c8e8', `燃料 ${Math.ceil(ship.fuel)}`);
  drawBar(ctx, 450, 18, 170, 20, ship.hull / 100, ship.hull > 30 ? '#37c978' : '#e8632c', `船体 ${Math.ceil(ship.hull)}`);

  ctx.font = `600 16px ${FONT}`;
  ctx.fillStyle = '#cfe0ff';
  const found = discoveryCount(world);
  ctx.fillText(`发现 ${found}/${DISCOVERY_TARGET + 2}`, 650, 35);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fb4d8';
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`航行时间 ${formatTime(state.elapsed)}`, VIEW_WIDTH - 18, 35);

  // Controls reminder, bottom left.
  ctx.textAlign = 'left';
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = 'rgba(207,224,255,0.75)';
  ctx.fillText('WASD / 方向键推进 · 鼠标点击设定航向 / 扫描行星 · E 采集 · P 暂停 · R 重开 · M 静音', 18, VIEW_HEIGHT - 14);
}

function drawBar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x + w / 2, y + h - 5);
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ---- Discovery log ----

function drawLog(ctx, state) {
  const entries = state.log.slice(-6);
  const x = 18;
  const y = 72;
  const lineHeight = 22;
  const height = 30 + entries.length * lineHeight;
  ctx.fillStyle = 'rgba(5,10,24,0.66)';
  ctx.fillRect(x, y, 330, height);
  ctx.strokeStyle = 'rgba(120,200,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, 330, height);
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#78c8ff';
  ctx.fillText('☰ 发现记录', x + 12, y + 20);
  ctx.font = `13px ${FONT}`;
  entries.forEach((entry, i) => {
    ctx.fillStyle = i === entries.length - 1 ? '#ffe9a8' : '#cfe0ff';
    ctx.fillText(entry, x + 12, y + 44 + i * lineHeight, 306);
  });
}

// ---- Minimap ----

function drawMinimap(ctx, state) {
  const { world, ship } = state;
  const w = 190;
  const h = 135;
  const x = VIEW_WIDTH - w - 16;
  const y = 72;
  ctx.fillStyle = 'rgba(5,10,24,0.66)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(120,200,255,0.35)';
  ctx.strokeRect(x, y, w, h);
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#78c8ff';
  ctx.fillText('星图', x + 8, y + 16);

  const sx = (wx) => x + 8 + (wx / WORLD_WIDTH) * (w - 16);
  const sy = (wy) => y + 22 + (wy / WORLD_HEIGHT) * (h - 30);
  for (const planet of world.planets) {
    ctx.fillStyle = planet.discovered ? '#ffd76a' : planet.color;
    ctx.beginPath();
    ctx.arc(sx(planet.x), sy(planet.y), planet.kind === 'home' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const ruin of world.ruins) {
    ctx.fillStyle = '#b48ce8';
    ctx.fillRect(sx(ruin.x) - 2, sy(ruin.y) - 2, 4, 4);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 6, 0, Math.PI * 2);
  ctx.stroke();

  // Camera viewport rectangle.
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(sx(state.camera.x), sy(state.camera.y), (VIEW_WIDTH / WORLD_WIDTH) * (w - 16), (VIEW_HEIGHT / WORLD_HEIGHT) * (h - 30));
}

// ---- Banners and screens ----

function drawBanner(ctx, state, now) {
  if (!state.banner) return;
  const age = (now - state.banner.at) / 1000;
  if (age > 3.2) {
    state.banner = null;
    return;
  }
  const alpha = age < 2.6 ? 1 : 1 - (age - 2.6) / 0.6;
  ctx.globalAlpha = alpha;
  ctx.font = `700 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(state.banner.text, VIEW_WIDTH / 2, 108);
  if (state.banner.sub) {
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText(state.banner.sub, VIEW_WIDTH / 2, 134);
  }
  ctx.globalAlpha = 1;
}

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function drawTitle(ctx, state) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `700 58px ${FONT}`;
  ctx.fillText('星图远航', VIEW_WIDTH / 2, 220);
  ctx.fillStyle = '#78c8ff';
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText('STARLIGHT VOYAGE', VIEW_WIDTH / 2, 262);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `17px ${FONT}`;
  ctx.fillText('驾驶飞船穿越星图，发现七颗行星，采集星尘水晶。', VIEW_WIDTH / 2, 320);
  ctx.fillText('燃料有限——规划航线，穿过小行星带时小心船体。', VIEW_WIDTH / 2, 348);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = `15px ${FONT}`;
  ctx.fillText('WASD / 方向键推进 · 鼠标点击设定航向或扫描行星 · 靠近行星按 E 采集', VIEW_WIDTH / 2, 408);
  ctx.fillStyle = '#ffd76a';
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('按 Enter 或点击开始', VIEW_WIDTH / 2, 470);
}

function drawPaused(ctx) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText('已暂停', VIEW_WIDTH / 2, 340);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('按 P 继续 · 按 R 重新开始', VIEW_WIDTH / 2, 380);
}

function drawVictory(ctx, state) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText('远航完成！七颗行星全部发现', VIEW_WIDTH / 2, 280);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `20px ${FONT}`;
  ctx.fillText(`星尘水晶 ${state.ship.crystals} · 用时 ${formatTime(state.elapsed)} · 船体 ${Math.ceil(state.ship.hull)}`, VIEW_WIDTH / 2, 340);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = `16px ${FONT}`;
  ctx.fillText('按 R 再来一次远航', VIEW_WIDTH / 2, 400);
}

function drawGameOver(ctx, state) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8632c';
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText(state.gameOverReason === 'fuel' ? '燃料耗尽，漂流在深空' : '船体损毁，远航结束', VIEW_WIDTH / 2, 280);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `20px ${FONT}`;
  const found = discoveryCount(state.world);
  ctx.fillText(`本次发现 ${found} 处 · 星尘水晶 ${state.ship.crystals}`, VIEW_WIDTH / 2, 340);
  ctx.fillStyle = '#9fb4d8';
  ctx.font = `16px ${FONT}`;
  ctx.fillText('按 R 重新开始', VIEW_WIDTH / 2, 400);
}
