/* The conversation and its line to the server, POST /a/chat on the same
   origin. No drawing happens here, Ask.tsx reads `get()` and draws it.

   The answer comes as server sent events, one JSON object per `data:`
   line. Text arrives a sentence at a time, so it is let out at an even
   pace, whole words only. Tool calls act the moment they arrive, and
   their cards show where the answer reaches them. One conversation per
   tab, kept in sessionStorage. */
import { bySlug, isStill, slugOf } from './lib';

export const MAX = 4000;
const TURNS = 16;
const QUIET = 60_000; /* this long without a byte means the line is dead */
const KEY = 'dd_talk';

export type Bit = { type: 'text'; text: string } | { type: 'tool'; name: string; input: Record<string, any> };
export type Msg = {
  id: string;
  role: 'user' | 'assistant';
  bits: Bit[];
  state: 'live' | 'done' | 'stopped' | 'error';
  error?: string;
  again?: boolean; /* trying again could help */
};
export type State = { cid: string; msgs: Msg[]; live: boolean; said: string };

/* ---------- where the visitor is ---------- */

/* Use the exact project the visitor came from, including company subpages. */
export const pageOf = (path: string): string | null => {
  if (path === '/cv/') return 'cv';
  const s = slugOf(path);
  if (!s || !bySlug(s)) return null;
  return s;
};
export const PHONE = '(max-width: 899px)';
export const isPhone = () => matchMedia(PHONE).matches;

const contextOf = () => {
  const viewport = isPhone() ? 'phone' : 'desktop';
  // Ask is a separate page. Its scroll position does not describe the project.
  return { section: '', scrolled: 0, viewport };
};

/* ---------- words ---------- */

const kindly = (status: number, said?: unknown) => {
  if (status === 413) return "that one's a bit long for me. mind sending a shorter one?";
  if (status === 429) return "that's a lot of texts at once. give me a minute and try again";
  if (status === 403) return 'i can only text back on daviddn.dev, in an everyday browser';
  if (typeof said === 'string' && said) return said;
  if (status === 400) return "something in that didn't come through. try saying it another way?";
  return 'something went wrong on my end. try again in a sec';
};
const UNSENT = "your text didn't reach me. check your connection and try again";
const DROPPED = 'i got cut off there. try again?';

class Trouble extends Error {
  constructor(message: string, public again = true) { super(message); }
}

export const textOf = (m: Msg) => m.bits.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();

/* What an answer put on screen, so the next one knows a card already
   answered, even when there were no words. */
const SHOWN: Record<string, (a: Record<string, any>) => string> = {
  show_timeline: () => 'the timeline card',
  show_contact: () => 'the contact card',
  show_resume: () => 'the resume card',
  show_projects: (a) => `project cards for ${(Array.isArray(a.slugs) ? a.slugs : []).join(', ')}`,
  open_project: (a) => `the ${a.slug} project page, which they were taken to`,
  close_project: () => 'nothing, the project page was already closed',
};
const historyOf = (msgs: Msg[]) => {
  const out: { role: Msg['role']; content: string }[] = [];
  msgs.forEach((m, i) => {
    if (m.role === 'user') {
      const next = msgs[i + 1];
      /* stopped before a word came, so it was taken back */
      if (next?.state === 'stopped' && !next.bits.length) return;
      const text = textOf(m), last = out[out.length - 1];
      /* the one before never got an answer, so they go together */
      if (last?.role === 'user') last.content = `${last.content}\n\n${text}`.slice(-MAX);
      else out.push({ role: 'user', content: text.slice(0, MAX) });
      return;
    }
    const text = textOf(m);
    const shown = m.bits.flatMap((b) => (b.type === 'tool' && SHOWN[b.name] ? [SHOWN[b.name](b.input)] : []));
    const content = shown.length ? `${text}${text ? '\n\n' : ''}(on screen: ${shown.join('; ')})` : text;
    if (content) out.push({ role: 'assistant', content });
  });
  return out.slice(-TURNS);
};

/* Citation marks are for another client. One still arriving waits. */
const unmarked = (t: string) => t.replace(/ ?\[\[[^\]]*\]\]/g, '').replace(/ ?\[\[[^\]]*\]?$/, '');

/* ---------- letting the text out ---------- */

const sizeOf = (bits: Bit[]) => bits.reduce((n, b) => n + (b.type === 'text' ? b.text.length : 1), 0);
/* the first n characters, never part of a word */
const upTo = (bits: Bit[], n: number, ended: boolean): Bit[] => {
  const out: Bit[] = [];
  for (let i = 0; i < bits.length && n > 0; i++) {
    const b = bits[i];
    if (b.type !== 'text') { out.push(b); n -= 1; continue; }
    const whole = n >= b.text.length;
    if (whole && (ended || i < bits.length - 1)) out.push(b);
    else {
      const t = b.text.slice(0, n), cut = Math.max(t.lastIndexOf(' '), t.lastIndexOf('\n'));
      const text = !whole && /\s/.test(b.text[n] ?? '') ? t : t.slice(0, cut + 1);
      if (text.trim()) out.push({ type: 'text', text });
      break;
    }
    n -= b.text.length;
  }
  return out;
};

/* ---------- the conversation ---------- */

const newId = () => {
  try { return crypto.randomUUID(); } catch { return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`; }
};
export const EMPTY: State = { cid: '', msgs: [], live: false, said: '' };

export class Talk {
  private state = EMPTY;
  private ears = new Set<() => void>();
  private run: { stop: AbortController; raf: number; timer: number } | null = null;
  /* both are set by the component and always current */
  path = '/';
  act: (name: string, input: Record<string, any>) => void = () => {};

  get = () => this.state;
  hear = (f: () => void) => { this.ears.add(f); return () => { this.ears.delete(f); }; };
  private set(s: Partial<State>) { this.state = { ...this.state, ...s }; this.ears.forEach((f) => f()); }
  private patch(id: string, m: Partial<Msg>, s: Partial<State> = {}) {
    this.set({ msgs: this.state.msgs.map((x) => (x.id === id ? { ...x, ...m } : x)), ...s });
  }

  save = () => {
    try {
      const { cid, msgs } = this.state;
      if (msgs.length) sessionStorage.setItem(KEY, JSON.stringify({ cid, msgs })); else sessionStorage.removeItem(KEY);
    } catch { /* storage is full or blocked */ }
  };
  load() {
    if (this.state.msgs.length) return;
    let kept: { cid: string; msgs: Msg[] } | null = null;
    try { kept = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); } catch { /* blocked or broken */ }
    if (!kept?.cid || !Array.isArray(kept.msgs)) return;
    /* an answer the reload interrupted */
    const msgs = kept.msgs.map((m): Msg => (m.state !== 'live' ? m : m.bits.length ? { ...m, state: 'stopped' } : { ...m, state: 'error', error: DROPPED, again: true }));
    this.set({ cid: kept.cid, msgs });
  }

  send(text: string) {
    const t = text.trim().slice(0, MAX);
    if (!t || this.run) return false;
    if (!this.state.cid) this.set({ cid: newId() });
    this.answer([...this.state.msgs, { id: newId(), role: 'user', bits: [{ type: 'text', text: t }], state: 'done' }]);
    return true;
  }
  again() {
    const { msgs } = this.state, last = msgs[msgs.length - 1];
    if (this.run || last?.state !== 'error') return;
    this.answer(msgs.slice(0, -1));
  }
  stop() {
    if (!this.run) return;
    this.end();
    const last = this.state.msgs[this.state.msgs.length - 1];
    this.patch(last.id, { state: 'stopped' }, { live: false });
    this.save();
  }
  fresh() {
    this.end();
    this.set(EMPTY);
    this.save();
  }
  private end() {
    const r = this.run;
    this.run = null;
    if (r) { cancelAnimationFrame(r.raf); clearTimeout(r.timer); r.stop.abort(); }
  }

  private async answer(msgs: Msg[]) {
    const run = (this.run = { stop: new AbortController(), raf: 0, timer: 0 });
    const id = newId(), on = () => this.run === run;
    this.set({ msgs: [...msgs, { id, role: 'assistant', bits: [], state: 'live' }], live: true, said: '' });
    this.save();

    const bits: Bit[] = [];
    let ended = false, trouble: Trouble | null = null, finish = () => {};
    const done = new Promise<void>((r) => { finish = r; });

    /* the pace follows how much is waiting, and changes gently */
    let at = 0, pace = 60, then = 0, shown = '', going = false;
    const step = (now: number) => {
      going = false;
      if (!on()) return;
      const dt = then ? Math.min(0.05, (now - then) / 1000) : 1 / 60, size = sizeOf(bits);
      then = now;
      const want = ended ? Math.max(110, (size - at) / 0.5) : Math.max(60, (size - at) / 0.9);
      pace += (want - pace) * Math.min(1, dt * 7);
      at = document.hidden || isStill() ? size : Math.min(size, at + pace * dt);
      const view = upTo(bits, Math.floor(at), ended), key = `${view.length}:${sizeOf(view)}`;
      if (key !== shown) { shown = key; this.patch(id, { bits: view }); }
      if (at < size) tick(); else { then = 0; if (ended) finish(); }
    };
    const tick = () => {
      if (going || !on()) return;
      going = true;
      if (document.hidden) run.timer = window.setTimeout(() => step(performance.now()), 50);
      else run.raf = requestAnimationFrame(step);
    };
    /* a tab put in the background gets no frames, so nothing waits on one */
    const seen = () => { if (going) { cancelAnimationFrame(run.raf); clearTimeout(run.timer); going = false; tick(); } };
    document.addEventListener('visibilitychange', seen);

    try { await this.listen(msgs, run.stop, on, bits, tick); } catch (e) {
      trouble = e instanceof Trouble ? e : new Trouble(DROPPED);
    }
    if (on()) { ended = true; tick(); await done; }
    document.removeEventListener('visibilitychange', seen);
    if (!on()) return;
    this.run = null;
    const last = bits[bits.length - 1];
    if (last?.type === 'text') last.text = last.text.trimEnd();
    const said = [textOf({ bits } as Msg), trouble?.message].filter(Boolean).join(' ');
    this.patch(id, trouble ? { bits: [...bits], state: 'error', error: trouble.message, again: trouble.again } : { bits: [...bits], state: 'done' }, { live: false, said });
    this.save();
  }

  /* reads the stream into `bits` */
  private async listen(msgs: Msg[], stop: AbortController, on: () => boolean, bits: Bit[], tick: () => void) {
    let quiet = 0;
    const wait = () => { clearTimeout(quiet); quiet = window.setTimeout(() => stop.abort(), QUIET); };
    wait();
    try {
      let vid: string | null = null;
      try {
        if (navigator.doNotTrack !== '1' && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) {
          vid = localStorage.getItem('dd_v');
        }
      } catch { /* blocked */ }
      let res: Response;
      try {
        res = await fetch('/a/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vid, cid: this.state.cid, page: pageOf(this.path), context: contextOf(), messages: historyOf(msgs) }),
          signal: stop.signal,
        });
      } catch { throw new Trouble(UNSENT); }
      if (!res.ok || !res.body) {
        let said: unknown;
        try { said = (await res.json())?.error; } catch { /* not JSON */ }
        throw new Trouble(kindly(res.status, said), res.status !== 413 && res.status !== 403);
      }
      const reader = res.body.getReader(), decoder = new TextDecoder(), asked = new Set<string>();
      let buffer = '', raw = '', all = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (!on()) return;
        if (done) throw new Trouble(DROPPED);
        wait();
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (!line.startsWith('data:')) continue;
          let ev: { t?: string; v?: string; name?: string; input?: Record<string, any> };
          try { ev = JSON.parse(line.slice(5)); } catch { continue; }
          if (ev.t === 'text' && typeof ev.v === 'string') {
            /* a replay of everything so far keeps only what is new */
            const v = all.length >= 24 && ev.v.startsWith(all) ? ev.v.slice(all.length) : ev.v;
            if (!v) continue;
            all += v;
            const last = bits[bits.length - 1];
            if (last?.type === 'text') { raw += v; last.text = unmarked(raw); }
            else { raw = v.trimStart(); if (raw) bits.push({ type: 'text', text: unmarked(raw) }); }
            tick();
          } else if (ev.t === 'ui' && ev.name) {
            const input = ev.input ?? {}, key = ev.name + JSON.stringify(input);
            if (asked.has(key)) continue;
            asked.add(key);
            bits.push({ type: 'tool', name: ev.name, input });
            this.act(ev.name, input);
            tick();
          } else if (ev.t === 'error') throw new Trouble(ev.v || kindly(500));
          else if (ev.t === 'done') { reader.cancel().catch(() => {}); return; }
        }
      }
    } finally { clearTimeout(quiet); }
  }
}

/* ---------- text into pieces ---------- */

/* Bold and links, as plain data. `at` is where a piece starts, so it
   keeps its place while more text comes in behind it. */
export type Piece = { at: number; text: string; bold: boolean; href?: string };
const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)|((?:https?:\/\/|www\.)[^\s<>]+)|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)|(?<![\w@./-])((?:[a-z0-9-]+\.)+(?:com|ai|dev|io|co|vn|edu|org|net)(?![\w-])(?:\/[^\s<>]*)?)/gi;

const hrefOf = (to: string) => {
  try {
    const u = new URL(to, 'https://daviddn.dev');
    return /^(https?|mailto):$/.test(u.protocol) ? u.href : undefined;
  } catch { return undefined; }
};
export const piecesOf = (text: string, live: boolean): Piece[] => {
  let t = text.replace(/\[\*\*([^\]\n]+?)\*\*\]\(([^)\s]+)\)/g, '**[$1]($2)**');
  /* a written link shows once all of it is here */
  if (live) t = t.replace(/\[[^\]\n]*(?:\](?:\([^)\s]*)?)?$/, '');
  const out: Piece[] = [], runs = t.split('**');
  let at = 0;
  runs.forEach((r, i) => {
    let bold = i % 2 === 1;
    /* an opening mark that never closed is only two stars */
    if (bold && i === runs.length - 1 && !live) { bold = false; r = `**${r}`; at -= 2; }
    let from = 0;
    const put = (s: string, off: number, href?: string) => { if (s) out.push({ at: at + off, text: s, bold, href }); };
    for (const m of r.matchAll(LINK)) {
      let s = m[0], label = m[1] ?? '', href: string | undefined;
      if (m[2]) href = hrefOf(m[2]);
      else {
        if (!m[4]) s = s.replace(/[.,!?;:'")\]]+$/, '');
        label = m[3] ? s.replace(/^https?:\/\/(www\.)?|\/$/g, '') : s;
        href = hrefOf(m[4] ? `mailto:${s}` : /^https?:/i.test(s) ? s : `https://${s}`);
      }
      put(r.slice(from, m.index), from);
      put(label, m.index, href);
      from = m.index + s.length;
    }
    put(r.slice(from), from);
    at += r.length + 2;
  });
  return out;
};
/* the path, when a link stays on this site */
export const insideOf = (href: string) => {
  const u = new URL(href);
  return /^(www\.)?daviddn\.dev$/.test(u.hostname) && !/\.\w+$/.test(u.pathname) ? u.pathname.replace(/\/?$/, '/') + u.hash : null;
};

/* One conversation for the whole visit. It lives outside the page, so an
   answer on its way keeps writing while the visitor looks elsewhere. */
export const talk = new Talk();
