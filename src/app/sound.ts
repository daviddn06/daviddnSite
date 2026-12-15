/* Small sounds, made in the browser, nothing downloaded, quiet on purpose.
   On until the visitor turns it off, and nothing plays before their first
   click or key, as browsers require. */
type Kind = 'page' | 'open' | 'close' | 'copy' | 'send' | 'on';

let ctx: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null;
let on = true, last = 0;
try { on = localStorage.getItem('dd_sound') !== '0'; } catch { /* blocked */ }

export const soundOn = () => on;
export function setSound(v: boolean) {
  on = v;
  try { localStorage.setItem('dd_sound', v ? '1' : '0'); } catch { /* blocked */ }
  if (v) play('on');
}

/* the audio context is made on the first press, never before */
export function wake() {
  if (ctx || typeof AudioContext === 'undefined') { ctx?.state === 'suspended' && ctx.resume(); return; }
  ctx = new AudioContext();
  const comp = ctx.createDynamicsCompressor();
  out = ctx.createGain(); out.gain.value = 0.9;
  out.connect(comp).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

/* one scale for everything, so it always sounds like one instrument */
const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568, 1760];
const note = (i: number) => SCALE[Math.max(0, Math.min(SCALE.length - 1, Math.round(i)))];
/* a hair of difference every time, so a repeat is never quite a copy */
const drift = () => 1 + (Math.random() - 0.5) * 0.008;

/* a soft mallet: the note, plus a bright overtone that dies away fast */
function pluck(f: number, at: number, len: number, peak: number) {
  f *= drift();
  tone(f, f, at, len, peak);
  tone(f * 4, f * 4, at, len * 0.18, peak * 0.35);
}

function tone(f0: number, f1: number, at: number, len: number, peak: number, type: OscillatorType = 'sine') {
  const o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(out!); o.start(at); o.stop(at + len + 0.02);
}

function air(at: number, len: number, from: number, to: number, peak: number) {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.4;
  f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + len * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(f).connect(g).connect(out!); s.start(at); s.stop(at + len + 0.02);
}

/* how deep a page is: the top pages, a company, one of its projects */
const depth = (p: string) => (p.startsWith('/projects/') && p !== '/projects/' ? (p.split('/')[2].includes('-') ? 2 : 1) : 0);
const TOP = ['/', '/gallery/', '/about/'];

/* Few sounds, only when something happens: a page opens (one note, higher
   going in, lower coming back), the chat opens or closes, a message goes,
   the address is copied. Never on hover or on every click, and never two
   within a quarter second. */
export function play(kind: Kind, arg?: number | { from: string; to: string }) {
  if (!on || !ctx || !out || ctx.state !== 'running' || document.hidden || matchMedia('(pointer: coarse)').matches) return;
  const now = performance.now();
  if (now - last < 250) return;
  last = now;
  const t = ctx.currentTime;
  if (kind === 'page' && typeof arg === 'object') {
    const a = depth(arg.from), b = depth(arg.to);
    const n = b > a ? 6 + b : b < a ? 3 - a : 4 + Math.max(0, TOP.indexOf(arg.to));
    return pluck(note(n), t, 0.45, 0.018);
  }
  if (kind === 'open') { air(t, 0.24, 600, 2200, 0.025); return pluck(note(7), t + 0.1, 0.4, 0.014); }
  if (kind === 'close') return air(t, 0.2, 2000, 600, 0.02);
  if (kind === 'copy') { pluck(note(7), t, 0.3, 0.016); return pluck(note(9), t + 0.06, 0.4, 0.014); }
  if (kind === 'send') return pluck(note(8), t, 0.22, 0.016);
  if (kind === 'on') return pluck(note(6), t, 0.35, 0.018);
}
