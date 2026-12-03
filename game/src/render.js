// Canvas drawing: the circuit, the cars, the HUD, the start lights and the
// title/finish screens. Everything is drawn from the world state, so a
// screenshot is always a frame of the real game.
import { COLORS, GAME_TITLE, LAPS_TO_WIN, SPEED_KMH, TRACK_HALF_WIDTH, TRACK_NAME, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { SCREEN_FINISH, SCREEN_RACE, SCREEN_TITLE, formatTime, playerCar } from './world.js';
import { makeRng } from './random.js';

const GRASS_DOTS = (() => {
  const rng = makeRng(20261202);
  const dots = [];
  for (let i = 0; i < 900; i += 1) dots.push({ x: rng() * 3600, y: rng() * 2600, r: 2 + rng() * 5, light: rng() > 0.5 });
  return dots;
})();

const TREES = (() => {
  const rng = makeRng(77);
  const trees = [];
  for (let i = 0; i < 70; i += 1) trees.push({ x: 120 + rng() * 3360, y: 120 + rng() * 2360, r: 14 + rng() * 16 });
  return trees;
})();

export function screenFor(world) {
  return world.screen;
}

function drawTrackPath(ctx, track) {
  ctx.beginPath();
  ctx.moveTo(track.samples[0][0], track.samples[0][1]);
  for (let i = 1; i < track.samples.length; i += 1) ctx.lineTo(track.samples[i][0], track.samples[i][1]);
  ctx.closePath();
}

function strokeTrack(ctx, track, width, style) {
  drawTrackPath(ctx, track);
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawKerb(ctx, track) {
  // Alternating red/white kerb ring: short strokes along the centreline at the
  // outer edge width, so the circuit reads as a race track at a glance.
  const count = track.samples.length;
  const segLen = 5;
  for (let i = 0; i < count; i += segLen) {
    ctx.beginPath();
    ctx.moveTo(track.samples[i][0], track.samples[i][1]);
    for (let k = 1; k <= segLen; k += 1) {
      const s = track.samples[(i + k) % count];
      ctx.lineTo(s[0], s[1]);
    }
    ctx.strokeStyle = Math.floor(i / segLen) % 2 === 0 ? COLORS.kerbRed : COLORS.kerbWhite;
    ctx.lineWidth = (TRACK_HALF_WIDTH + 16) * 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    ctx.stroke();
  }
}

function drawStartLine(ctx, track) {
  const s = track.samples[0];
  const h = track.headings[0];
  const nx = -Math.sin(h);
  const ny = Math.cos(h);
  const half = TRACK_HALF_WIDTH;
  const rows = 2;
  const cols = 8;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const along = (r - 0.5) * 14;
      const across = -half + (c + 0.5) * (half * 2 / cols);
      const x = s[0] + Math.cos(h) * along + nx * across;
      const y = s[1] + Math.sin(h) * along + ny * across;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#ffffff';
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(h);
      ctx.fillRect(-7, -half / cols, 14, (half * 2) / cols);
      ctx.restore();
    }
  }
}

function drawCar(ctx, car, scale) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  const L = 34 * scale;
  const W = 17 * scale;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-L / 2 + 3, -W / 2 + 4, L, W);
  // Body.
  ctx.fillStyle = car.tune.color;
  roundRect(ctx, -L / 2, -W / 2, L, W, 5 * scale);
  ctx.fill();
  ctx.fillStyle = car.tune.dark;
  ctx.fillRect(-L * 0.32, -W / 2, L * 0.1, W);
  // Nose stripe and spoiler.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-L * 0.1, -W * 0.28, L * 0.42, W * 0.56);
  ctx.fillStyle = car.tune.dark;
  ctx.fillRect(-L / 2 - 3 * scale, -W / 2 - 2 * scale, 4 * scale, W + 4 * scale);
  // Windshield and rear window.
  ctx.fillStyle = '#101826';
  roundRect(ctx, L * 0.08, -W * 0.36, L * 0.2, W * 0.72, 3 * scale);
  ctx.fill();
  roundRect(ctx, -L * 0.3, -W * 0.36, L * 0.12, W * 0.72, 3 * scale);
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#0c0c0c';
  const ww = 7 * scale;
  const wh = 4 * scale;
  ctx.fillRect(-L * 0.32, -W / 2 - wh + 1, ww, wh);
  ctx.fillRect(-L * 0.32, W / 2 - 1, ww, wh);
  ctx.fillRect(L * 0.3, -W / 2 - wh + 1, ww, wh);
  ctx.fillRect(L * 0.3, W / 2 - 1, ww, wh);
  // Number on the roof.
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(11 * scale)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(car.tune.number, 0, 0);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMinimap(ctx, world) {
  const { track } = world;
  const x = VIEW_WIDTH - 208;
  const y = VIEW_HEIGHT - 148;
  const w = 188;
  const h = 128;
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, x - 8, y - 8, w + 16, h + 16, 10);
  ctx.fill();
  const sx = w / track.bounds.width;
  const sy = h / track.bounds.height;
  const sc = Math.min(sx, sy);
  const ox = x + (w - track.bounds.width * sc) / 2;
  const oy = y + (h - track.bounds.height * sc) / 2;
  ctx.beginPath();
  ctx.moveTo(ox + (track.samples[0][0] - track.bounds.minX) * sc, oy + (track.samples[0][1] - track.bounds.minY) * sc);
  for (let i = 1; i < track.samples.length; i += 1) {
    ctx.lineTo(ox + (track.samples[i][0] - track.bounds.minX) * sc, oy + (track.samples[i][1] - track.bounds.minY) * sc);
  }
  ctx.closePath();
  ctx.strokeStyle = '#9aa3b2';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const car of world.cars) {
    ctx.fillStyle = car.tune.color;
    ctx.beginPath();
    ctx.arc(ox + (car.x - track.bounds.minX) * sc, oy + (car.y - track.bounds.minY) * sc, car.isPlayer ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawHud(ctx, world) {
  const player = playerCar(world);
  // Top-left: lap and position.
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, 14, 12, 300, 64, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, LAPS_TO_WIN)}/${LAPS_TO_WIN}`, 30, 42);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = player.position === 1 ? COLORS.hudAccent : COLORS.hudText;
  ctx.fillText(`P${player.position || 4}/4`, 200, 42);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#c8d0dc';
  ctx.fillText(TRACK_NAME.toUpperCase(), 30, 64);
  // Top-right: speed.
  const kmh = Math.round(Math.abs(player.speed) * SPEED_KMH);
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, VIEW_WIDTH - 214, 12, 200, 64, 10);
  ctx.fill();
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${kmh}`, VIEW_WIDTH - 74, 48);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#c8d0dc';
  ctx.fillText('km/h', VIEW_WIDTH - 30, 48);
  ctx.textAlign = 'left';
  // Bottom-left: lap times.
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, 14, VIEW_HEIGHT - 96, 250, 82, 10);
  ctx.fill();
  ctx.fillStyle = '#c8d0dc';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('CURRENT LAP', 30, VIEW_HEIGHT - 70);
  ctx.fillText('LAST LAP', 30, VIEW_HEIGHT - 48);
  ctx.fillText('BEST LAP', 30, VIEW_HEIGHT - 26);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 15px system-ui, monospace';
  ctx.fillText(formatTime(world.raceTime - player.lapStart), 150, VIEW_HEIGHT - 70);
  ctx.fillText(formatTime(player.lastLap), 150, VIEW_HEIGHT - 48);
  ctx.fillStyle = COLORS.hudAccent;
  ctx.fillText(formatTime(player.bestLap), 150, VIEW_HEIGHT - 26);
  drawMinimap(ctx, world);
  // Off-track warning.
  if (player.offTrack) {
    ctx.fillStyle = '#ff5d5d';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OFF TRACK — SLOWING DOWN', VIEW_WIDTH / 2, 108);
    ctx.textAlign = 'left';
  }
}

function drawLights(ctx, world) {
  if (world.lights <= 0) return;
  const cx = VIEW_WIDTH / 2;
  const cy = 150;
  ctx.fillStyle = 'rgba(8,12,24,0.85)';
  roundRect(ctx, cx - 120, cy - 34, 240, 68, 12);
  ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(cx - 64 + i * 64, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = i < world.lights ? '#ff2e2e' : '#3a2020';
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.lights > 0 ? 'GET READY…' : 'GO!', cx, cy + 56);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6, 10, 22, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(GAME_TITLE, VIEW_WIDTH / 2, 170);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${TRACK_NAME}  •  3 LAPS  •  4 CARS`, VIEW_WIDTH / 2, 210);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#dfe6ef';
  ctx.fillText('Brake early, cut the apex, beat Vera, Kip and Mara to the flag.', VIEW_WIDTH / 2, 246);
  // Start button.
  ctx.fillStyle = COLORS.hudAccent;
  roundRect(ctx, VIEW_WIDTH / 2 - 130, 300, 260, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1200';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('▶  START RACE', VIEW_WIDTH / 2, 340);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('↑ / W accelerate    ↓ / S brake    ← → / A D steer    R restart    M mute', VIEW_WIDTH / 2, 410);
  ctx.fillText('Mouse: hold and point left or right of your car to steer. Click START or press Enter.', VIEW_WIDTH / 2, 438);
  ctx.fillStyle = '#9fb0c3';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Best lap this session: ' + formatTime(world.bestSessionLap || 0), VIEW_WIDTH / 2, 480);
  ctx.textAlign = 'left';
}

function drawFinish(ctx, world) {
  ctx.fillStyle = 'rgba(6, 10, 22, 0.62)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const player = playerCar(world);
  const px = VIEW_WIDTH / 2 - 260;
  const py = 96;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, px, py, 520, 470, 14);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(player.position === 1 ? '🏆 YOU WIN!' : 'RACE FINISHED', VIEW_WIDTH / 2, py + 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`You finished P${player.position}/4 — ${TRACK_NAME}`, VIEW_WIDTH / 2, py + 92);
  ctx.font = 'bold 17px system-ui, sans-serif';
  let y = py + 140;
  ctx.textAlign = 'left';
  for (const row of world.results) {
    ctx.fillStyle = row.isPlayer ? COLORS.hudAccent : '#ffffff';
    ctx.fillText(`P${row.position}`, px + 36, y);
    ctx.fillStyle = row.color;
    ctx.fillRect(px + 92, y - 14, 18, 18);
    ctx.fillStyle = row.isPlayer ? COLORS.hudAccent : '#ffffff';
    ctx.fillText(`${row.name}  #${row.number} — ${row.carName}`, px + 122, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatTime(row.time), px + 484, y);
    ctx.textAlign = 'left';
    y += 34;
  }
  ctx.fillStyle = '#c8d0dc';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Your best lap: ${formatTime(player.bestLap)}`, VIEW_WIDTH / 2, py + 330);
  ctx.fillStyle = COLORS.hudAccent;
  roundRect(ctx, VIEW_WIDTH / 2 - 130, py + 360, 260, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1200';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('↻  RACE AGAIN  (R)', VIEW_WIDTH / 2, py + 397);
  ctx.textAlign = 'left';
}

export function render(ctx, world, camera) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const { track } = world;
  if (world.screen === SCREEN_TITLE) {
    // Cover shot: the whole circuit, so its shape reads in one glance.
    const b = track.bounds;
    const sc = Math.min(VIEW_WIDTH / (b.width + 260), VIEW_HEIGHT / (b.height + 260));
    const ox = (VIEW_WIDTH - b.width * sc) / 2 - b.minX * sc;
    const oy = (VIEW_HEIGHT - b.height * sc) / 2 - b.minY * sc;
    ctx.translate(ox, oy);
    ctx.scale(sc, sc);
    drawWorld(ctx, world, 1.6);
    ctx.restore();
    drawTitle(ctx, world);
    return;
  }
  const player = playerCar(world);
  const zoom = camera.zoom;
  ctx.translate(VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-player.x, -player.y);
  drawWorld(ctx, world, 1);
  ctx.restore();
  if (world.screen === SCREEN_RACE) {
    drawHud(ctx, world);
    drawLights(ctx, world);
    if (world.raceTime < 1.2 && world.lights === 0) {
      ctx.fillStyle = '#7CFC66';
      ctx.font = 'bold 52px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GO!', VIEW_WIDTH / 2, 240);
      ctx.textAlign = 'left';
    }
  } else if (world.screen === SCREEN_FINISH) {
    drawHud(ctx, world);
    drawFinish(ctx, world);
  }
}

function drawWorld(ctx, world, carScale) {
  const { track } = world;
  // Grass with texture dots.
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(-400, -400, 4400, 3400);
  for (const d of GRASS_DOTS) {
    ctx.fillStyle = d.light ? COLORS.grassLight : COLORS.grassDark;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sand runoff patches outside two corners.
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath(); ctx.ellipse(3050, 900, 150, 90, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(900, 2150, 170, 80, -0.3, 0, Math.PI * 2); ctx.fill();
  // Trees kept clear of the asphalt.
  for (const t of TREES) {
    ctx.fillStyle = '#1d5c22';
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f8f3a';
    ctx.beginPath(); ctx.arc(t.x - 4, t.y - 4, t.r * 0.7, 0, Math.PI * 2); ctx.fill();
  }
  drawKerb(ctx, track);
  strokeTrack(ctx, track, TRACK_HALF_WIDTH * 2, COLORS.asphalt);
  strokeTrack(ctx, track, TRACK_HALF_WIDTH * 2 - 18, COLORS.asphaltInner);
  // Centre dashes.
  ctx.setLineDash([34, 30]);
  strokeTrack(ctx, track, 4, 'rgba(255,255,255,0.55)');
  ctx.setLineDash([]);
  drawStartLine(ctx, track);
  // Skid marks and dust.
  for (const s of world.skid) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.fillStyle = 'rgba(10,10,10,0.4)';
    ctx.fillRect(-8, -8, 16, 3);
    ctx.fillRect(-8, 5, 16, 3);
    ctx.restore();
  }
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Rivals first, player on top.
  for (const car of world.cars) if (!car.isPlayer) drawCar(ctx, car, carScale);
  drawCar(ctx, playerCar(world), carScale);
}

export const TITLE_BUTTON = { x: VIEW_WIDTH / 2 - 130, y: 300, w: 260, h: 62 };
export const FINISH_BUTTON = { x: VIEW_WIDTH / 2 - 130, y: 96 + 360, w: 260, h: 56 };
