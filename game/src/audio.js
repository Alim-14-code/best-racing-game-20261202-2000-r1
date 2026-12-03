// Synthesised sound, no audio files: a WebAudio engine hum that follows speed,
// start-light beeps, a scrape rasp and a finish fanfare. Created lazily on the
// first user gesture so the page never needs audio permission up front.
export function makeAudio() {
  const audio = { ctx: null, engine: null, engineGain: null, muted: false, started: false };
  audio.ensure = function ensure() {
    if (audio.ctx || audio.started) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio.ctx = new Ctx();
      audio.started = true;
      const osc = audio.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      const gain = audio.ctx.createGain();
      gain.gain.value = 0;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audio.ctx.destination);
      osc.start();
      audio.engine = osc;
      audio.engineGain = gain;
    } catch {
      audio.ctx = null;
    }
  };
  audio.setEngine = function setEngine(speedRatio, racing) {
    if (!audio.ctx || !audio.engine || audio.muted) return;
    const t = audio.ctx.currentTime;
    audio.engine.frequency.setTargetAtTime(55 + speedRatio * 165, t, 0.08);
    audio.engineGain.gain.setTargetAtTime(racing ? 0.045 + speedRatio * 0.05 : 0, t, 0.1);
  };
  audio.beep = function beep(freq, dur, when = 0) {
    if (!audio.ctx || audio.muted) return;
    const t = audio.ctx.currentTime + when;
    const osc = audio.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = freq;
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(audio.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };
  audio.scrape = function scrape() {
    if (!audio.ctx || audio.muted) return;
    const len = audio.ctx.sampleRate * 0.12;
    const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.5;
    const src = audio.ctx.createBufferSource();
    src.buffer = buf;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const gain = audio.ctx.createGain();
    gain.gain.value = 0.25;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.ctx.destination);
    src.start();
  };
  audio.fanfare = function fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => audio.beep(f, 0.35, i * 0.14));
  };
  return audio;
}
