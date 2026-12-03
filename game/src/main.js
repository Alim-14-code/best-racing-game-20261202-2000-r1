// Neon Apex Circuit: entry point. Owns the canvas, the fixed-step loop, the
// camera, the title/finish buttons and the ?shot= deterministic scenes.
import { STEP, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { makeAudio } from './audio.js';
import { makeInput, pressed, readDrive } from './input.js';
import { FINISH_BUTTON, TITLE_BUTTON, render } from './render.js';
import { stageShot } from './shots.js';
import { buildTrack } from './track.js';
import { SCREEN_FINISH, SCREEN_RACE, SCREEN_TITLE, makeWorld, playerCar, resetRace, startLights, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const track = buildTrack();
const world = makeWorld(track, 1);
const input = makeInput(canvas);
const audio = makeAudio();
const camera = { zoom: 0.85 };
let bestSessionLap = 0;
let lastScrape = 0;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;
if (shot) stageShot(shot, world);

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.width = Math.round(VIEW_WIDTH * scale * window.devicePixelRatio);
  canvas.height = Math.round(VIEW_HEIGHT * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.round(VIEW_HEIGHT * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

function inButton(click, btn) {
  if (!click) return false;
  // Canvas is centred in the window; map client coords back to view coords.
  const r = canvas.getBoundingClientRect();
  const x = (click.x - r.left) * (VIEW_WIDTH / r.width);
  const y = (click.y - r.top) * (VIEW_HEIGHT / r.height);
  return x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h;
}

function tick(dt) {
  const player = playerCar(world);
  if (world.screen === SCREEN_TITLE) {
    if (pressed(input, 'Enter', 'Space') || inButton(input.clicked, TITLE_BUTTON)) {
      audio.ensure();
      resetRace(world);
      startLights(world);
      audio.beep(440, 0.15);
    }
  } else if (world.screen === SCREEN_RACE) {
    if (pressed(input, 'KeyR')) { resetRace(world); startLights(world); }
    if (pressed(input, 'KeyM')) { audio.muted = !audio.muted; }
    const drive = shot
      ? { throttle: 0, brake: 0, steer: 0 }
      : readDrive(input, canvas.getBoundingClientRect().width / 2);
    stepWorld(world, dt, drive);
    if (player.scraping && world.raceTime - lastScrape > 0.4) { audio.scrape(); lastScrape = world.raceTime; }
    audio.setEngine(Math.min(1, Math.abs(player.speed) / 640), world.lights === 0);
    if (player.bestLap && (!bestSessionLap || player.bestLap < bestSessionLap)) bestSessionLap = player.bestLap;
    if (world.screen === SCREEN_FINISH) audio.fanfare();
  } else if (world.screen === SCREEN_FINISH) {
    if (pressed(input, 'Enter', 'KeyR', 'Space') || inButton(input.clicked, FINISH_BUTTON)) {
      audio.ensure();
      world.bestSessionLap = bestSessionLap;
      resetRace(world);
      startLights(world);
    }
  }
  input.clicked = null;
  if (input.keys.has('Enter') || input.keys.has('Space')) input.keys.delete('Enter'), input.keys.delete('Space');
  // Camera: follow the player, zooming out slightly with speed.
  const targetZoom = 0.85 - Math.min(0.18, Math.abs(player.speed) / 640 * 0.18);
  camera.zoom += (targetZoom - camera.zoom) * 0.05;
  status.textContent = world.screen === SCREEN_RACE
    ? `Lap ${player.lap} of 3, position ${player.position || 4} of 4, ${Math.round(Math.abs(player.speed) * 0.42)} kilometres per hour`
    : world.screen === SCREEN_FINISH ? `Race finished, you placed ${player.position || 4} of 4` : 'Neon Apex Circuit title screen';
}

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) {
    acc += dt;
    while (acc >= STEP) { tick(STEP); acc -= STEP; }
  }
  ctx.setTransform(canvas.width / VIEW_WIDTH, 0, 0, canvas.height / VIEW_HEIGHT, 0, 0);
  render(ctx, world, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
