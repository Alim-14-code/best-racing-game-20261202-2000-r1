// Neon Apex Circuit: every tunable number for the race lives here.
// Track shape, car tuning, race length and the on-screen palette.
export const GAME_TITLE = 'NEON APEX CIRCUIT';
export const TRACK_NAME = 'Ember Ridge Circuit';
export const LAPS_TO_WIN = 3;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const STEP = 1 / 60;

// World size and the closed centreline of the circuit (Catmull-Rom control points).
export const TRACK_POINTS = [
  [620, 620], [1380, 470], [2180, 520], [2880, 700], [3220, 1080],
  [3010, 1580], [3320, 1980], [2620, 2220], [1820, 2060], [1180, 2260],
  [580, 2020], [340, 1420],
];
export const TRACK_HALF_WIDTH = 62;
export const KERB_WIDTH = 16;
export const SAMPLE_COUNT = 720;

// Car tuning: player car is the quickest off the line, rivals trade top speed for grip.
export const PLAYER_TUNE = {
  name: 'YOU', carName: 'Comet S7', color: '#ffcf3d', dark: '#c78d00',
  number: '7', accel: 430, brake: 760, topSpeed: 640, grip: 1.0, aiSkill: 1.0,
};
export const RIVAL_TUNES = [
  { name: 'VERA', carName: 'Volt RX', color: '#3dd6ff', dark: '#0a7fa8', number: '21', accel: 400, brake: 720, topSpeed: 612, grip: 0.98, aiSkill: 0.97 },
  { name: 'KIP', carName: 'Solar GT', color: '#ff5d7a', dark: '#a8122f', number: '33', accel: 415, brake: 700, topSpeed: 598, grip: 0.96, aiSkill: 0.94 },
  { name: 'MARA', carName: 'Drift Owl', color: '#7CFC66', dark: '#2f8f1d', number: '88', accel: 390, brake: 740, topSpeed: 585, grip: 1.02, aiSkill: 0.91 },
];

// Speed shown to the player: world px/s mapped to km/h.
export const SPEED_KMH = 0.42;

export const COLORS = {
  grass: '#2e7d32', grassDark: '#276b2b', grassLight: '#35873a',
  asphalt: '#3b4048', asphaltInner: '#434954', kerbRed: '#d23b3b', kerbWhite: '#f2f2f2',
  edgeLine: '#f5f5f5', sand: '#c9a86a', hudBg: 'rgba(8, 12, 24, 0.78)',
  hudText: '#ffffff', hudAccent: '#ffcf3d', panel: 'rgba(10, 16, 32, 0.88)',
};
