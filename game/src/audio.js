// Tiny synthesized sound: kicks, whistles and a crowd swell. No audio files.
let context = null;
let crowdGain = null;

export function unlockAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  context = new AudioCtor();
  const seconds = 2;
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.94 + white * 0.06;
    data[i] = last * 2.4;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 720;
  filter.Q.value = 0.55;
  crowdGain = context.createGain();
  crowdGain.gain.value = 0.018;
  source.connect(filter).connect(crowdGain).connect(context.destination);
  source.start();
}

function tone(frequency, duration, type, volume, slideTo = frequency) {
  if (!context) return;
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

export function kickSound(power = 0.4) {
  tone(118 + power * 50, 0.11, 'sine', 0.10 + power * 0.12, 52);
}

export function bounceSound() {
  tone(210, 0.07, 'triangle', 0.045, 130);
}

export function whistleSound(long = false) {
  if (!context) return;
  const bursts = long ? [0, 0.22, 0.44] : [0];
  for (const delay of bursts) {
    window.setTimeout(() => tone(2350, long ? 0.34 : 0.16, 'square', 0.025, 2280), delay * 1000);
  }
}

export function crowdRoar() {
  if (!context || !crowdGain) return;
  const now = context.currentTime;
  crowdGain.gain.cancelScheduledValues(now);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
  crowdGain.gain.linearRampToValueAtTime(0.16, now + 0.12);
  crowdGain.gain.exponentialRampToValueAtTime(0.022, now + 2.4);
  tone(523, 0.22, 'triangle', 0.05);
  window.setTimeout(() => tone(659, 0.22, 'triangle', 0.05), 130);
  window.setTimeout(() => tone(784, 0.34, 'triangle', 0.06), 260);
}
