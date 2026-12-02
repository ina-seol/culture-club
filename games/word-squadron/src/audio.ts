// 효과음과 배경음악은 Web Audio 로 직접 만들고, 영어는 브라우저 음성으로 읽습니다.
let ac: AudioContext | null = null;
let master: GainNode, sfxBus: GainNode, musicBus: GainNode;

export function audio() {
  if (!ac) {
    ac = new AudioContext();
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.5; sfxBus.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
  }
  if (ac.state === 'suspended') void ac.resume();
  return ac;
}

function tone(type: OscillatorType, f0: number, f1: number, dur: number, vol = 0.3, at = 0) {
  const a = audio(), t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur: number, vol = 0.3, cut = 1800) {
  const a = audio(), t = a.currentTime;
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(); s.buffer = b;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut;
  const g = a.createGain(); g.gain.value = vol;
  s.connect(f).connect(g).connect(sfxBus); s.start(t);
}

export const sfx = {
  shoot: () => tone('square', 880, 1320, 0.07, 0.12),
  flap: () => tone('triangle', 440, 760, 0.09, 0.1),
  right: () => { [660, 880, 1175, 1568].forEach((f, i) => tone('square', f, f, 0.09, 0.16, i * 0.06)); noise(0.25, 0.25, 2400); },
  wrong: () => { tone('sawtooth', 220, 110, 0.22, 0.2); tone('square', 233, 117, 0.22, 0.1); },
  pop: () => { noise(0.18, 0.2, 3000); tone('square', 1200, 600, 0.08, 0.1); },
  hurt: () => { noise(0.6, 0.45, 900); tone('sawtooth', 300, 60, 0.6, 0.2); },
  dive: () => tone('triangle', 900, 300, 0.45, 0.12),
  clear: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('square', f, f, 0.12, 0.14, i * 0.1)),
  over: () => [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * 0.98, 0.3, 0.2, i * 0.22)),
};

// 배경음악: 8마디 칩튠 (베이스 + 멜로디), 미리 0.2초씩 예약해서 끊기지 않게
const BPM = 128, STEP = 60 / BPM / 2;
const BASS = [45, 45, 57, 45, 43, 43, 55, 43, 41, 41, 53, 41, 43, 43, 55, 47];
const LEAD = [69, 0, 72, 74, 76, 0, 74, 72, 71, 0, 67, 0, 69, 71, 72, 0, 69, 0, 72, 74, 76, 79, 76, 74, 72, 0, 71, 0, 67, 0, 0, 0];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
let musicOn = false, next = 0, step = 0, timer = 0;
function schedule() {
  const a = audio();
  while (next < a.currentTime + 0.2) {
    const b = BASS[(step >> 1) % BASS.length];
    if (step % 2 === 0) note('triangle', hz(b), STEP * 1.8, 0.32, next);
    const l = LEAD[step % LEAD.length];
    if (l) note('square', hz(l), STEP * 0.9, 0.07, next);
    if (step % 4 === 2) hat(next);
    next += STEP; step++;
  }
}
function note(type: OscillatorType, f: number, dur: number, vol: number, t: number) {
  const a = audio(), o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(musicBus); o.start(t); o.stop(t + dur + 0.02);
}
function hat(t: number) {
  const a = audio(), b = a.createBuffer(1, 1200, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = 0.06;
  s.connect(f).connect(g).connect(musicBus); s.start(t);
}
export function setMusic(on: boolean) {
  musicOn = on;
  const a = audio();
  musicBus.gain.cancelScheduledValues(a.currentTime);
  musicBus.gain.setTargetAtTime(on ? MUSIC_VOL : 0, a.currentTime, 0.1);
  if (on && !timer) { next = a.currentTime + 0.05; timer = window.setInterval(schedule, 60); }
  if (!on && timer) { clearInterval(timer); timer = 0; }
}
export const isMusicOn = () => musicOn;
const MUSIC_VOL = 0.55;
function duck(on: boolean) { if (ac && musicOn) musicBus.gain.setTargetAtTime(on ? MUSIC_VOL * 0.3 : MUSIC_VOL, ac.currentTime, 0.08); }

// 영어 음성
let voice: SpeechSynthesisVoice | null = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => /en-US/i.test(v.lang) && /Google|Samantha|Aria|Jenny|Zira/i.test(v.name)) ?? vs.find((v) => /^en(-|_)US/i.test(v.lang)) ?? vs.find((v) => /^en/i.test(v.lang)) ?? null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
export function speak(text: string, rate = 0.85) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US'; if (voice) u.voice = voice; u.rate = rate;
  u.onstart = () => duck(true); u.onend = () => duck(false); u.onerror = () => duck(false);
  speechSynthesis.speak(u);
}
