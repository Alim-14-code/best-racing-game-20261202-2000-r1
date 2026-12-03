// Deterministic screenshot scenes behind ?shot=start|play|end&seed=1.
// Each one plays the real race forward from a fresh grid with a simple
// autopilot driving the player car, so the frame is what a real race looks
// like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { computeAiDrive } from './car.js';
import { SCREEN_FINISH, SCREEN_RACE, SCREEN_TITLE, resetRace, startLights, stepWorld } from './world.js';

const PLAY_SECONDS = 34;
const END_LIMIT_SECONDS = 300;

/** Autopilot: the same racing-line controls the rivals use, at full pace. */
function autopilot(world) {
  const player = world.cars.find((c) => c.isPlayer);
  return computeAiDrive(player, world.track, world.raceTime, 7);
}

export function stageShot(name, world) {
  resetRace(world);
  if (name !== 'play' && name !== 'end') {
    world.screen = SCREEN_TITLE;
    return SCREEN_TITLE;
  }
  startLights(world);
  // Run the lights, then race with the autopilot at the wheel.
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const steps = Math.floor(limit / STEP);
  for (let i = 0; i < steps; i += 1) {
    const drive = world.lights > 0 ? { throttle: 0, brake: 0, steer: 0 } : autopilot(world);
    stepWorld(world, STEP, drive);
    if (world.screen === SCREEN_FINISH) break;
  }
  if (world.screen === SCREEN_FINISH) return SCREEN_FINISH;
  return SCREEN_RACE;
}
