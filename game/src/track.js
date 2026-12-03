// Ember Ridge Circuit: a closed Catmull-Rom centreline, sampled into a dense
// polyline. Every car measures its race progress as distance along this line,
// so laps, positions and the AI racing line all come from one source.
import { SAMPLE_COUNT, TRACK_HALF_WIDTH, TRACK_POINTS } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const samples = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const per = SAMPLE_COUNT / n;
    for (let k = 0; k < per; k += 1) samples.push(catmullRom(p0, p1, p2, p3, k / per));
  }
  // Cumulative arc length and heading per sample.
  const cum = [0];
  for (let i = 1; i <= samples.length; i += 1) {
    const a = samples[i - 1];
    const b = samples[i % samples.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cum[samples.length];
  const headings = samples.map((_, i) => {
    const a = samples[(i - 1 + samples.length) % samples.length];
    const b = samples[(i + 1) % samples.length];
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  });
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const [x, y] of samples) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return {
    samples, cum, length, headings,
    bounds: { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY },
  };
}

/** Sample index nearest to (x, y), searching a window around a previous guess. */
export function nearestSample(track, x, y, guess) {
  const count = track.samples.length;
  let best = guess;
  let bestD = Infinity;
  const window = 60;
  for (let o = -window; o <= window; o += 1) {
    const i = (((guess + o) % count) + count) % count;
    const s = track.samples[i];
    const d = (s[0] - x) * (s[0] - x) + (s[1] - y) * (s[1] - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

/** Signed lateral offset from the centreline at sample i (positive = left of travel). */
export function lateralOffset(track, i, x, y) {
  const s = track.samples[i];
  const h = track.headings[i];
  const dx = x - s[0];
  const dy = y - s[1];
  return -dx * Math.sin(h) + dy * Math.cos(h);
}

/** Point on the centreline `ahead` px past sample i, shifted sideways by `lat`. */
export function pointAhead(track, i, ahead, lat) {
  const count = track.samples.length;
  let walked = 0;
  let j = i;
  while (walked < ahead) {
    const next = (j + 1) % count;
    const step = next === 0 ? track.length - track.cum[j] : track.cum[next] - track.cum[j];
    walked += step;
    j = next;
    if (j === i) break;
  }
  const s = track.samples[j];
  const h = track.headings[j];
  return [s[0] - Math.sin(h) * lat, s[1] + Math.cos(h) * lat, h];
}

/** How sharp the road ahead is: 0 = straight, 1 = hairpin. Used for AI braking. */
export function curvatureAhead(track, i, ahead) {
  const a = track.headings[i];
  const b = pointAhead(track, i, ahead, 0)[2];
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return Math.abs(d);
}

export function isOnTrack(track, x, y, guess) {
  return nearestSample(track, x, y, guess).dist <= TRACK_HALF_WIDTH;
}
