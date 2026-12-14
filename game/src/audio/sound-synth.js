// Every sound is synthesised with Web Audio on the fly: no sound files, nothing loaded.
let ac = null;
let muted = false;

export function unlockAudio() {
  if (!ac) {
    try {
      ac = new AudioContext();
    } catch {
      ac = null;
    }
  }
  if (ac && ac.state === 'suspended') ac.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function noise(dur, filterFreq, gain, type = 'lowpass') {
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(ac.destination);
  src.start();
}

function tone(freq, dur, gain, type = 'sine', slide = 0) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + dur + 0.02);
}

export function sfx(name) {
  if (!ac || muted || ac.state !== 'running') return;
  switch (name) {
    case 'whoosh': noise(0.35, 1800, 0.25, 'bandpass'); break;
    case 'plop': tone(420, 0.12, 0.25, 'sine', -260); noise(0.15, 900, 0.12); break;
    case 'tick': tone(900, 0.05, 0.08, 'triangle'); break;
    case 'bite': tone(300, 0.2, 0.3, 'sine', -180); noise(0.3, 700, 0.25); break;
    case 'strike': tone(660, 0.08, 0.2, 'square'); tone(990, 0.12, 0.15, 'triangle'); break;
    case 'reel': tone(1400 + Math.random() * 300, 0.025, 0.04, 'square'); break;
    case 'splash': noise(0.6, 1400, 0.45); tone(180, 0.3, 0.2, 'sine', -100); break;
    case 'snap': tone(1800, 0.06, 0.25, 'sawtooth', -1500); break;
    case 'chime': [784, 988, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.5, 0.12, 'triangle'), i * 90)); break;
    case 'coin': tone(1320, 0.09, 0.12, 'square'); setTimeout(() => tone(1760, 0.12, 0.1, 'square'), 70); break;
    case 'click': tone(700, 0.04, 0.06, 'triangle'); break;
  }
}
