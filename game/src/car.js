// Car physics and AI driving: one car model for the player and the rivals.
// Steering bites harder at low speed, grip bleeds off in a slide, grass drags,
// and the walls push a car back onto the asphalt instead of letting it through.
import { TRACK_HALF_WIDTH } from './config.js';
import { curvatureAhead, lateralOffset, nearestSample, pointAhead } from './track.js';

export function makeCar(tune, x, y, angle) {
  return {
    tune, x, y, angle, speed: 0, steer: 0,
    sample: 0, lap: 1, progress: 0, totalProgress: 0, finished: false,
    finishTime: 0, lapStart: 0, lastLap: 0, bestLap: 0, offTrack: false,
    drifting: false, scraping: false, lapTimes: [],
  };
}

function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** Advance one car a step: throttle 0..1, brake 0..1, steer -1..1. */
export function stepCar(car, track, dt, throttle, brake, steer) {
  const tune = car.tune;
  const grip = car.offTrack ? 0.55 : tune.grip;
  const top = car.offTrack ? tune.topSpeed * 0.42 : tune.topSpeed;
  if (throttle > 0) car.speed += tune.accel * throttle * dt;
  if (brake > 0) {
    car.speed -= (car.speed > 0 ? tune.brake : tune.accel * 0.7) * brake * dt;
    if (car.speed < -150) car.speed = -150;
  }
  // Rolling drag and grass drag.
  car.speed -= car.speed * (car.offTrack ? 0.9 : 0.22) * dt;
  if (car.speed > top) car.speed = top;
  if (Math.abs(car.speed) < 4 && throttle === 0 && brake === 0) car.speed = 0;

  // Steering: full lock at a crawl, gentle at top speed; sliding bleeds grip.
  const speedFactor = Math.min(1, Math.abs(car.speed) / 260);
  const turnRate = steer * (2.6 - 1.5 * speedFactor) * grip;
  const slide = Math.abs(steer) > 0.75 && Math.abs(car.speed) > 340;
  car.drifting = slide;
  car.angle += turnRate * dt * Math.sign(car.speed || 1) * Math.min(1, Math.abs(car.speed) / 120 + 0.25);
  if (slide) car.speed *= 1 - 0.25 * dt;

  car.x += Math.cos(car.angle) * car.speed * dt;
  car.y += Math.sin(car.angle) * car.speed * dt;

  // Track limits: find the nearest centreline sample, push back inside the walls.
  const near = nearestSample(track, car.x, car.y, car.sample);
  car.sample = near.index;
  const lat = lateralOffset(track, near.index, car.x, car.y);
  const limit = TRACK_HALF_WIDTH + 26;
  car.offTrack = near.dist > TRACK_HALF_WIDTH;
  car.scraping = false;
  if (Math.abs(lat) > limit) {
    const h = track.headings[near.index];
    const push = Math.abs(lat) - limit;
    // Push back toward the centreline: position is centre + lat * leftNormal,
    // so the correction is the opposite of the signed lateral direction.
    const nx = Math.sin(h) * Math.sign(lat);
    const ny = -Math.cos(h) * Math.sign(lat);
    car.x += nx * push;
    car.y += ny * push;
    car.speed *= 0.55;
    car.scraping = true;
  }
  car.progress = track.cum[near.index];
}

/** AI control choice: chase a point up the racing line, brake early for corners. */
export function computeAiDrive(car, track, raceTime, rngPhase) {
  // Off the road, the only job is to get back on it: aim at the centreline
  // just ahead of the nearest sample instead of a point up the racing line.
  const ahead = car.offTrack ? 40 : 120 + Math.abs(car.speed) * 0.45;
  const lat = car.offTrack ? 0 : Math.sin(raceTime * 0.35 + rngPhase) * 22;
  const [tx, ty] = pointAhead(track, car.sample, ahead, lat);
  const want = Math.atan2(ty - car.y, tx - car.x);
  const diff = wrapAngle(want - car.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));
  const corner = Math.max(
    curvatureAhead(track, car.sample, 200),
    curvatureAhead(track, car.sample, 350),
    curvatureAhead(track, car.sample, 500),
  );
  // Hairpins still need a crawl speed, never a full stop: a zero target speed
  // parks the car at the corner entry forever. Reading the worst corner in the
  // next 500 px brakes early enough to make the turn at speed.
  const cornerSpeed = Math.max(200, 640 - corner * 520);
  let throttle = car.speed < cornerSpeed * car.tune.aiSkill ? 1 : 0;
  let brake = car.speed > cornerSpeed * car.tune.aiSkill + 40 ? 1 : 0;
  // Anti-stall: a car at a standstill always pulls away.
  if (car.speed < 25) { throttle = 1; brake = 0; }
  return { throttle, brake, steer };
}

/** AI driver: compute the controls, then apply them. */
export function driveAi(car, track, dt, raceTime, rngPhase) {
  const drive = computeAiDrive(car, track, raceTime, rngPhase);
  stepCar(car, track, dt, drive.throttle, drive.brake, drive.steer);
  return drive;
}
