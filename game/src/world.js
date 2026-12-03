// Race state: grid, start lights, laps, live positions and the finish table.
// Progress is total distance along the centreline, so the field order is always
// exact even when cars are side by side on different parts of the track.
import { LAPS_TO_WIN, PLAYER_TUNE, RIVAL_TUNES } from './config.js';
import { driveAi, makeCar, stepCar } from './car.js';
import { lateralOffset } from './track.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_RACE = 'race';
export const SCREEN_FINISH = 'finish';

export function makeWorld(track, seed) {
  const world = {
    track, seed, screen: SCREEN_TITLE, raceTime: 0, lights: 0, lightsTimer: 0,
    cars: [], particles: [], skid: [], results: [], message: '',
    camera: { x: 0, y: 0, zoom: 1 },
  };
  resetRace(world);
  return world;
}

function gridSpot(track, row, col) {
  // Grid slots just behind the start line, two abreast.
  const back = 26 + row * 46;
  const lat = col === 0 ? -26 : 26;
  const idx = (track.samples.length - Math.round(back / (track.length / track.samples.length))) % track.samples.length;
  const s = track.samples[idx];
  const h = track.headings[idx];
  return { x: s[0] - Math.sin(h) * lat, y: s[1] + Math.cos(h) * lat, angle: h, sample: idx };
}

export function resetRace(world) {
  const { track } = world;
  world.cars = [];
  // Player starts last on the grid (P4) so the race is a fight forward.
  const tunes = [RIVAL_TUNES[0], RIVAL_TUNES[1], RIVAL_TUNES[2], PLAYER_TUNE];
  const spots = [gridSpot(track, 0, 0), gridSpot(track, 0, 1), gridSpot(track, 1, 0), gridSpot(track, 1, 1)];
  for (let i = 0; i < 4; i += 1) {
    const car = makeCar(tunes[i], spots[i].x, spots[i].y, spots[i].angle);
    car.sample = spots[i].sample;
    car.progress = track.cum[spots[i].sample];
    // Grid slots sit behind the line: progress starts negative so the first
    // crossing starts lap 1 instead of completing one.
    car.totalProgress = car.progress - track.length;
    car.isPlayer = i === 3;
    world.cars.push(car);
  }
  world.raceTime = 0;
  world.lights = 0;
  world.lightsTimer = 0;
  world.results = [];
  world.particles = [];
  world.skid = [];
  world.message = '';
}

export function startLights(world) {
  world.screen = SCREEN_RACE;
  world.lights = 3;
  world.lightsTimer = 0;
  world.raceTime = 0;
  for (const car of world.cars) {
    car.lapStart = 0;
    car.lap = 1;
  }
}

function lapOf(car, track) {
  return Math.floor(car.totalProgress / track.length) + 1;
}

export function stepWorld(world, dt, drive) {
  const { track } = world;
  if (world.screen !== SCREEN_RACE) return;
  // Start lights: 3 reds, one a second, then green — cars hold until green.
  if (world.lights > 0) {
    world.lightsTimer += dt;
    const lit = Math.min(3, Math.floor(world.lightsTimer / 0.8) + 1);
    world.lights = world.lightsTimer >= 2.4 ? 0 : lit;
    if (world.lights === 0) world.raceTime = 0;
    return;
  }
  world.raceTime += dt;
  const player = world.cars.find((c) => c.isPlayer);
  // Player drive (or autopilot in screenshots).
  const prevTotal = player.totalProgress;
  stepCar(player, track, dt, drive.throttle, drive.brake, drive.steer);
  updateProgress(player, track, dt);
  if (player.drifting || player.offTrack) spawnTrail(world, player);
  // Rivals follow the racing line.
  for (const car of world.cars) {
    if (car.isPlayer || car.finished) continue;
    driveAi(car, track, dt, world.raceTime, car.tune.number.charCodeAt(0));
    updateProgress(car, track, dt);
    if (car.drifting) spawnTrail(world, car);
  }
  // Lap crossings and finishes: a crossing only banks a lap time once a full
  // lap has been run (the grid start behind the line does not count).
  for (const car of world.cars) {
    const lap = lapOf(car, track);
    if (lap > car.lap && !car.finished) {
      if (car.lap >= 1) {
        const lapTime = world.raceTime - car.lapStart;
        car.lapTimes.push(lapTime);
        car.lastLap = lapTime;
        if (!car.bestLap || lapTime < car.bestLap) car.bestLap = lapTime;
      }
      car.lapStart = world.raceTime;
      car.lap = lap;
      if (lap > LAPS_TO_WIN) {
        car.finished = true;
        car.finishTime = world.raceTime;
        if (car.isPlayer) world.message = 'FINISH';
      }
    }
  }
  // Live positions by total progress.
  const order = [...world.cars].sort((a, b) => b.totalProgress - a.totalProgress);
  order.forEach((car, i) => { car.position = i + 1; });
  void prevTotal;
  // Race ends when the player crosses the line; rivals keep their order.
  // Unfinished rivals get an estimated finish from their remaining distance.
  if (player.finished) {
    for (const car of world.cars) {
      if (!car.finished) {
        const remaining = LAPS_TO_WIN * track.length - car.totalProgress;
        const pace = Math.max(200, Math.abs(car.speed));
        car.finishTime = world.raceTime + remaining / pace;
      }
    }
    world.results = order.map((car) => ({
      name: car.tune.name, carName: car.tune.carName, color: car.tune.color,
      number: car.tune.number, time: car.finishTime, bestLap: car.bestLap,
      isPlayer: car.isPlayer, position: car.position,
    }));
    world.screen = SCREEN_FINISH;
  }
  // Particles fade.
  for (const p of world.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  world.particles = world.particles.filter((p) => p.life > 0);
  if (world.skid.length > 400) world.skid.splice(0, world.skid.length - 400);
}

function updateProgress(car, track, dt) {
  void dt;
  const lapLen = track.length;
  const s = car.progress;
  const prevS = car.prevS ?? s;
  // Accumulate small wrapped deltas instead of deriving the lap from the raw
  // sample: the nearest sample can jump while a car is off the road, and a
  // jump must never look like dozens of laps. A real step moves ~11 px.
  let delta = s - prevS;
  if (delta > lapLen / 2) delta -= lapLen;
  if (delta < -lapLen / 2) delta += lapLen;
  if (Math.abs(delta) < 400) car.totalProgress += delta;
  car.prevS = s;
}

function spawnTrail(world, car) {
  const back = 14;
  const bx = car.x - Math.cos(car.angle) * back;
  const by = car.y - Math.sin(car.angle) * back;
  world.particles.push({
    x: bx, y: by, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30,
    life: 0.6, color: car.offTrack ? '#c9a86a' : '#e8e8e8', size: 5 + Math.random() * 6,
  });
  world.skid.push({ x: bx, y: by, angle: car.angle, life: 1 });
}

export function playerCar(world) {
  return world.cars.find((c) => c.isPlayer);
}

export function formatTime(t) {
  if (!t || t <= 0) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}
