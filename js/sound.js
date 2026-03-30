// ============================================================
// SchwerbeCivilization — Sound System (Web Audio API)
// ============================================================

let audioCtx = null;
let masterGain = null;
let musicGain = null;
let sfxGain = null;
let musicEnabled = true;
let sfxEnabled = true;

export function initAudio() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.4;
  masterGain.connect(audioCtx.destination);

  musicGain = audioCtx.createGain();
  musicGain.gain.value = 0.25;
  musicGain.connect(masterGain);

  sfxGain = audioCtx.createGain();
  sfxGain.gain.value = 0.5;
  sfxGain.connect(masterGain);
}

export function toggleMusic() {
  musicEnabled = !musicEnabled;
  if (musicGain) musicGain.gain.value = musicEnabled ? 0.25 : 0;
  return musicEnabled;
}

export function toggleSfx() {
  sfxEnabled = !sfxEnabled;
  if (sfxGain) sfxGain.gain.value = sfxEnabled ? 0.5 : 0;
  return sfxEnabled;
}

function ensureAudio() {
  if (!audioCtx) initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

function playTone(freq, duration, type = 'square', gain = 0.3, target = sfxGain) {
  ensureAudio();
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.value = gain;
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(g);
  g.connect(target);
  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + duration);
}

function playNoise(duration, gain = 0.1) {
  ensureAudio();
  const bufferSize = audioCtx.sampleRate * duration;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  const g = audioCtx.createGain();
  g.gain.value = gain;
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  source.connect(g);
  g.connect(sfxGain);
  source.start();
}

// --- Sound Effects ---

export function playSelect() {
  playTone(600, 0.08, 'square', 0.15);
}

export function playMove() {
  playTone(400, 0.06, 'square', 0.1);
  setTimeout(() => playTone(500, 0.06, 'square', 0.1), 60);
}

export function playAttack() {
  playNoise(0.15, 0.2);
  playTone(200, 0.2, 'sawtooth', 0.15);
  setTimeout(() => playTone(150, 0.15, 'sawtooth', 0.1), 100);
}

export function playBuild() {
  playTone(300, 0.1, 'triangle', 0.15);
  setTimeout(() => playTone(400, 0.1, 'triangle', 0.15), 100);
  setTimeout(() => playTone(500, 0.12, 'triangle', 0.15), 200);
}

export function playResearch() {
  playTone(500, 0.1, 'sine', 0.15);
  setTimeout(() => playTone(600, 0.1, 'sine', 0.15), 120);
  setTimeout(() => playTone(800, 0.15, 'sine', 0.15), 240);
}

export function playWonder() {
  const notes = [400, 500, 600, 800, 1000];
  notes.forEach((f, i) => {
    setTimeout(() => playTone(f, 0.2, 'sine', 0.12), i * 150);
  });
}

export function playFoundCity() {
  playTone(300, 0.15, 'triangle', 0.15);
  setTimeout(() => playTone(400, 0.15, 'triangle', 0.15), 150);
  setTimeout(() => playTone(500, 0.2, 'triangle', 0.15), 300);
  setTimeout(() => playTone(600, 0.25, 'sine', 0.12), 450);
}

export function playEndTurn() {
  playTone(440, 0.08, 'sine', 0.1);
  setTimeout(() => playTone(330, 0.12, 'sine', 0.1), 80);
}

export function playVictory() {
  const notes = [523, 659, 784, 1047, 784, 1047];
  notes.forEach((f, i) => {
    setTimeout(() => playTone(f, 0.3, 'sine', 0.15), i * 200);
  });
}

export function playDefeat() {
  const notes = [400, 350, 300, 250, 200];
  notes.forEach((f, i) => {
    setTimeout(() => playTone(f, 0.3, 'sawtooth', 0.1), i * 250);
  });
}

export function playError() {
  playTone(200, 0.15, 'square', 0.15);
  setTimeout(() => playTone(150, 0.15, 'square', 0.15), 150);
}

export function playNewEra() {
  const notes = [400, 500, 600, 500, 600, 800];
  notes.forEach((f, i) => {
    setTimeout(() => playTone(f, 0.2, 'sine', 0.12), i * 170);
  });
}

export function playUnitDeath() {
  playNoise(0.2, 0.15);
  playTone(300, 0.3, 'sawtooth', 0.08);
  setTimeout(() => playTone(200, 0.3, 'sawtooth', 0.06), 150);
}

export function playClick() {
  playTone(800, 0.04, 'square', 0.08);
}

// --- Diplomacy Sounds ---

export function playDeclareWar() {
  // Ominous descending brass-like hit
  playNoise(0.08, 0.1);
  playTone(120, 0.4, 'sawtooth', 0.14);
  setTimeout(() => playTone(100, 0.4, 'sawtooth', 0.12), 150);
  setTimeout(() => playTone(80,  0.5, 'sawtooth', 0.10), 300);
}

export function playPeace() {
  // Gentle ascending resolution
  const notes = [330, 392, 440, 523];
  notes.forEach((f, i) => {
    setTimeout(() => playTone(f, 0.25, 'sine', 0.1), i * 160);
  });
}

export function playAlliance() {
  // Warm two-part fanfare
  const notes = [392, 523, 659, 523, 659, 784];
  notes.forEach((f, i) => {
    setTimeout(() => playTone(f, 0.22, 'sine', 0.1), i * 140);
  });
  setTimeout(() => playTone(523, 0.4, 'triangle', 0.08), 200);
}

export function playDiplomacyOpen() {
  playTone(500, 0.06, 'sine', 0.08);
  setTimeout(() => playTone(600, 0.08, 'sine', 0.08), 80);
}

// --- Ambient Music (simple procedural) ---
let musicInterval = null;

const PENTATONIC = [262, 294, 330, 392, 440, 524, 588, 660];

export function startMusic() {
  ensureAudio();
  if (musicInterval) return;

  let noteIndex = 0;
  musicInterval = setInterval(() => {
    if (!musicEnabled) return;
    const note = PENTATONIC[noteIndex % PENTATONIC.length];
    const variation = Math.random() > 0.3 ? note : PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
    playTone(variation, 0.6, 'sine', 0.06, musicGain);

    // Occasional harmony
    if (Math.random() > 0.6) {
      const harmIdx = (noteIndex + 2) % PENTATONIC.length;
      setTimeout(() => playTone(PENTATONIC[harmIdx] * 0.5, 0.8, 'triangle', 0.04, musicGain), 200);
    }
    noteIndex++;
  }, 2000);
}

export function stopMusic() {
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
}

// Fanfares for specific events
export function playTitleFanfare() {
  ensureAudio();
  const notes = [
    { f: 392, t: 0, d: 0.3 },
    { f: 440, t: 200, d: 0.3 },
    { f: 523, t: 400, d: 0.4 },
    { f: 659, t: 700, d: 0.3 },
    { f: 784, t: 900, d: 0.5 },
    { f: 523, t: 1200, d: 0.3 },
    { f: 659, t: 1400, d: 0.3 },
    { f: 784, t: 1600, d: 0.6 },
  ];
  notes.forEach(n => {
    setTimeout(() => playTone(n.f, n.d, 'sine', 0.12), n.t);
  });
}
