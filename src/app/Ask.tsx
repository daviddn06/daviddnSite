/* Ask me anything, one question at a time. The question becomes the
   page's headline and the answer is written in beneath it as prose, with
   whatever it touches pulled in as the site's own pieces: a project's
   plate, the timeline as rows. There is no box to type in: the headline
   is the field. At rest it reads "Ask me anything" in grey with a caret,
   and what you type takes its place in ink. Ask another, Escape, or just
   starting to type lets the answer go and the headline is empty again. Earlier questions are never shown again, but they are still
   sent along, so a follow-up like "what about the second one?" works. */
import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { EMPTY, MAX, insideOf, piecesOf, talk, type Bit, type Msg } from './stream';
import { Icon } from './Icons';
import { Mark } from './Mark';
import { Plate } from './Plate';
import { bySlug, glide, isStill, quick, slugOf, type Project } from './lib';
import { companies, earlier, own, years } from '../data/work.js';
import { play } from './sound';

/* the page a visitor came from, so the first questions can be about it */
export const came = { from: '/' };

/* ---------- setting the words ---------- */

/* the answers are written casually, in lower case; read as an article they
   get sentence case and a capital I */
const I = /(^|[\s("“[*])i(?=$|['’](?:m|ve|ll|d|s)\b|[\s,.!?;:)"”\]*])/g;
/* names keep their own spelling, though never inside an address */
const NAMES = [...new Set([...companies, ...own, ...earlier].map((p: Project) => p.name as string).filter((n) => /^[A-Z]/.test(n) && n.length > 3)
  .concat(['ShoSoft AI', 'ShoSoft', 'Reve AI', 'Reve', 'Sightpane', 'Vecka', 'Handoff', 'Wedge Studio', 'USC Marshall', 'USC', 'Iovine and Young', 'Claude Code', 'Claude', 'Codex', 'OpenAI', 'GitHub', 'LinkedIn', 'Figma', 'Los Angeles', 'Ho Chi Minh City', 'Vietnam', 'AI', 'UI', 'UX', 'MCP', 'API']))]
  .sort((a, b) => b.length - a.length);
const NAMED = new RegExp(`(?<![\\w./@-])(${NAMES.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\w@-]|\\.\\w)`, 'gi');
const proper = Object.fromEntries(NAMES.map((n) => [n.toLowerCase(), n]));
export const typeset = (t: string) => t
  .replace(NAMED, (m) => (m === m.toLowerCase() ? proper[m.toLowerCase()] ?? m : m))
  .replace(I, '$1I')
  /* a question quoted inside a sentence does not end it */
  .replace(/(^\s*|[.!?]\)?\s+|\n\s*(?:[-*•]\s+)?)((?:\*\*|\[)*)([a-z])/g, (_, a, b, c) => a + b + c.toUpperCase());
const ASKING = /^(who|what|when|where|why|how|which|is|are|do|does|did|can|could|would|will|should|have|has)\b/i;
export const asHeading = (q: string) => {
  let t = typeset(q.trim().replace(/\s+/g, ' '));
  if (ASKING.test(t) && !/[.!?]$/.test(t)) t += '?';
  return t;
};

/* ---------- the site's own pieces, inside an answer ---------- */

/* projects as the site shows them: the picture on its colour, then a line */
function Pictures({ list }: { list: Project[] }) {
  if (!list.length) return null;
  return (
    <ul className="work ask-pieces" data-many={list.length > 1 || undefined}>
      {list.map((p) => (
        <li key={p.slug} className="tile">
          <a href={`/projects/${p.slug}/`}>
            <Plate p={p.items ? p.items[0] : p} />
            <span className="cap">
              <Mark slug={p.slug} />
              <h3>{p.name}</h3>
              <span className="line">{p.items ? p.role : p.line}</span>
              <span className="side">{years(p)}<Icon name="open" /></span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/* the rest as the site's rows */
type R = { key: string; to: string; mark: React.ReactNode; name: string; line: string; side: string; out?: boolean };
const Rows = ({ rows }: { rows: R[] }) => (
  <ul className="rows ask-pieces">
    {rows.map((r) => (
      <li key={r.key}><a className="row" href={r.to} {...(r.out ? { target: '_blank', rel: 'noopener' } : {})}>{r.mark}<strong>{r.name}</strong><span>{r.line}</span><span className="year">{r.side}</span></a></li>
    ))}
  </ul>
);
const cv: R = { key: 'cv', to: '/cv/', mark: <Icon name="doc" />, name: 'Resume', line: 'One page', side: 'Open' };

/* newest first, by the month a project started */
const start = (p: Project) => Date.parse(`1 ${p.when.match(/[A-Z][a-z]{2} \d{4}/)?.[0] ?? `Jan ${p.when.match(/\d{4}/)?.[0]}`}`);
const timeline = [...companies, ...own, ...earlier].sort((a: Project, b: Project) => start(b) - start(a));

function Card({ bit }: { bit: Extract<Bit, { type: 'tool' }> }) {
  const { name, input } = bit;
  const pick = (s: unknown) => (Array.isArray(s) ? s : [s]).flatMap((x) => (typeof x === 'string' && bySlug(x)) || []);
  switch (name) {
    case 'open_project': return <Pictures list={pick(input.slug)} />;
    case 'show_projects': return <Pictures list={pick(input.slugs)} />;
    case 'show_timeline': return <Rows rows={timeline.map((p: Project) => ({ key: p.slug, to: `/projects/${p.slug}/`, mark: <Mark slug={p.slug} />, name: p.name, line: p.role, side: years(p) }))} />;
    case 'show_resume': return <Rows rows={[cv]} />;
    case 'show_contact': return (
      <Rows rows={[
        { key: 'mail', to: 'mailto:daviddn@usc.edu', mark: <Icon name="mail" />, name: 'Email', line: 'daviddn@usc.edu', side: 'Write' },
        { key: 'in', to: 'https://www.linkedin.com/in/daviddn', mark: <Icon name="linkedin" />, name: 'LinkedIn', line: 'linkedin.com/in/daviddn', side: 'Open', out: true },
        cv,
      ]} />
    );
    default: return null;
  }
}

/* ---------- an answer ---------- */

function Para({ text, live, soft }: { text: string; live: boolean; soft: boolean }) {
  /* while it is written each word comes out of a blur where it stays */
  const ink = (str: string, at: number) => {
    if (!soft) return str;
    let n = at;
    return str.split(/(\s+)/).map((w) => { const k = n; n += w.length; return /\S/.test(w) ? <span key={k} className="ask-word">{w}</span> : w; });
  };
  return (
    <p>
      {piecesOf(text, live).map((p) => {
        const str = ink(p.text, p.at), to = p.href && insideOf(p.href);
        const out = !p.href ? str
          : to ? <a href={to}>{str}</a>
          : <a href={p.href} {...(p.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{str}</a>;
        return p.bold ? <b key={p.at}>{out}</b> : <Fragment key={p.at}>{out}</Fragment>;
      })}
    </p>
  );
}

function Text({ text, live, soft }: { text: string; live: boolean; soft: boolean }) {
  const set = typeset(text);
  let at = 0;
  return (
    <>
      {set.split(/(\n{2,})/).map((para) => {
        const from = at;
        at += para.length;
        if (!para.trim()) return null;
        return <Para key={from} text={para} live={live} soft={soft} />;
      })}
    </>
  );
}

const Answer = memo(function Answer({ m, last }: { m: Msg; last: boolean }) {
  const live = m.state === 'live', [soft] = useState(live);
  return (
    <div className="ask-answer">
      {live && !m.bits.length && <i className="ask-dot" aria-hidden="true" />}
      {m.bits.map((b, i) => (b.type === 'text' ? <Text key={i} text={b.text} live={live} soft={soft} /> : <Card key={i} bit={b} />))}
      {m.state === 'stopped' && !m.bits.length && <p className="ask-small">Stopped before an answer.</p>}
      {m.state === 'error' && <p className="ask-small">{typeset(m.error ?? '')}{last && m.again && <button onClick={() => talk.again()}>Try again</button>}</p>}
    </div>
  );
});

/* ---------- the page ---------- */

const lastTurn = (msgs: Msg[]) => {
  const i = msgs.findLastIndex((m) => m.role === 'user');
  return i < 0 ? null : { q: msgs[i], a: msgs[i + 1] as Msg | undefined };
};
const said = (m?: Msg) => (m ? m.bits.map((b) => (b.type === 'text' ? b.text : '')).join('') : '');
const useTalk = () => {
  const state = useSyncExternalStore(talk.hear, talk.get, () => EMPTY);
  useEffect(() => { talk.load(); }, []);
  return state;
};

/* "the sales board", "the AI onboarding", "Sightpane" */
const called = (p: Project) => {
  if (p.slug === 'reve-campus') return 'the campus leaders hub';
  if (!p.of) return p.name;
  const n = p.name.replace(/^The /, '');
  return `the ${/^[A-Z]{2}/.test(n) ? n : n[0].toLowerCase() + n.slice(1)}`;
};

/* which answer was put away, so coming back does not bring it back */
const PUT = 'dd_ask_cleared';
const putAway = () => { try { return sessionStorage.getItem(PUT) ?? ''; } catch { return ''; } };

/* a key that writes a letter, not one that moves around or acts */
const writes = (e: KeyboardEvent) => e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey;
const elsewhere = (el: Element | null) => !!el && el !== document.body && el.id !== 'page' && /^(INPUT|TEXTAREA|SELECT)$|^true$/.test((el as HTMLElement).isContentEditable ? 'true' : el.tagName);

/* the rail's way in reads "Ask another" while an answer is on screen,
   and clicking it lets the answer go */
const rail = { shown: false, clear: () => {}, subs: new Set<() => void>() };
const hearRail = (f: () => void) => { rail.subs.add(f); return () => { rail.subs.delete(f); }; };
const setRail = (v: boolean) => { if (rail.shown !== v) { rail.shown = v; rail.subs.forEach((f) => f()); } };
export const useAnother = () => useSyncExternalStore(hearRail, () => rail.shown, () => false);
export const askAnother = () => rail.clear();

export function Ask() {
  const { msgs, live, said: spoken } = useTalk();
  const [text, setText] = useState('');
  const [cleared, setCleared] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [fading, setFading] = useState<ReturnType<typeof lastTurn>>(null); /* the answer going while its question is edited */
  const [focus, setFocus] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const ready = useRef(false); /* questions after the first draw are set in front of you */
  useLayoutEffect(() => { setCleared(putAway()); }, []);
  useEffect(() => { ready.current = true; }, []);

  const turn = lastTurn(msgs);
  const shown = turn && turn.q.id !== cleared ? turn : null;

  const caret = () => requestAnimationFrame(() => field.current?.focus({ preventScroll: true }));

  /* letting an answer go: it blurs away and the headline is empty again */
  const clear = () => {
    if (!shown || leaving) return;
    if (live) talk.stop();
    const id = shown.q.id;
    const done = () => {
      try { sessionStorage.setItem(PUT, id); } catch { /* blocked */ }
      setLeaving(false); setCleared(id);
      if (scrollY > 0) glide(0);
      caret();
    };
    if (field.current === document.activeElement || isStill() || matchMedia('(pointer: coarse)').matches) { field.current?.focus({ preventScroll: true }); return done(); }
    setLeaving(true);
    setTimeout(done, 280);
  };

  /* the question stays yours to edit: Backspace or a click puts it back in
     the field with the caret at its end, and the answer gives way */
  const edit = (trim: boolean) => {
    if (!shown || leaving) return;
    if (live) talk.stop();
    field.current?.focus({ preventScroll: true });
    const v = said(shown.q), next = trim ? Array.from(v).slice(0, -1).join('') : v;
    try { sessionStorage.setItem(PUT, shown.q.id); } catch { /* blocked */ }
    if (!isStill()) { setFading(shown); setTimeout(() => setFading(null), 300); }
    setCleared(shown.q.id);
    setText(next);
    requestAnimationFrame(() => { const f = field.current; if (f) { f.focus({ preventScroll: true }); f.setSelectionRange(next.length, next.length); } });
  };

  rail.clear = clear;
  useEffect(() => { setRail(!!shown); }, [!!shown]);
  useEffect(() => () => { setRail(false); rail.clear = () => {}; }, []);

  /* Escape lets the answer go; typing anywhere on the page writes in the
     headline, and over an answer, starts the next question */
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.isComposing || e.defaultPrevented || document.querySelector('dialog[open]')) return;
      const at = document.activeElement;
      if (e.key === 'Escape') {
        if (shown) { e.preventDefault(); clear(); } else if (at === field.current) field.current!.blur();
        return;
      }
      if ((e.key === 'Backspace' || e.key === 'Delete') && shown && at !== field.current && !elsewhere(at) && !e.metaKey && !e.ctrlKey) {
        e.preventDefault(); edit(e.key === 'Backspace');
        return;
      }
      if (!writes(e) || at === field.current || elsewhere(at) || (e.key === ' ' && at?.closest('button, a'))) return;
      if (shown && live) return;
      /* the letter lands in the field once it has the focus */
      field.current?.focus({ preventScroll: true });
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  /* arriving from the rail, the caret is ready */
  useEffect(() => {
    if (quick.back || shown || !matchMedia('(pointer: fine)').matches) return;
    const t = setTimeout(() => {
      const a = document.activeElement;
      if ((!a || a === document.body || a.id === 'page') && !field.current?.hasAttribute('data-hidden')) field.current?.focus({ preventScroll: true });
    }, 650);
    return () => clearTimeout(t);
  }, []);

  /* the headline grows with what is typed, and with the page's width */
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    const fit = () => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [text, !!shown]);

  /* a double Enter is one question */
  const turned = useRef(-Infinity);
  const send = (q: string) => {
    if (performance.now() - turned.current < 350 || live) return false;
    talk.path = came.from;
    if (!talk.send(q)) return false;
    play('send');
    turned.current = performance.now();
    setCleared('');
    try { sessionStorage.removeItem(PUT); } catch { /* blocked */ }
    if (scrollY > 0) glide(0);
    return true;
  };
  const fresh = () => {
    talk.fresh();
    setCleared('');
    setFading(null);
    try { sessionStorage.removeItem(PUT); } catch { /* blocked */ }
    glide(0);
    caret();
  };
  const submit = () => { if (send(text)) { setText(''); field.current?.blur(); } };
  const type = (v: string) => {
    if (shown) clear();
    setText(v.replace(/\n/g, ' '));
  };

  const from = bySlug(slugOf(came.from) ?? '');
  const tries = useMemo(() => [
    from ? [`why ${from.name} looks the way it does`, `Why did you design ${called(from)} this way?`] : ['your best work', "What's your best design work?"],
    ['what I\'m working on', 'What are you working on right now?'],
    ['how to reach me', 'How do I reach you?'],
  ], [from]);
  const still = !ready.current || quick.back;
  const q = shown ? said(shown.q) : '';
  const words = asHeading(q).split(' ');
  const done = shown?.a && shown.a.state !== 'live';

  return (
    <div className="ask-page" data-clearing={leaving || undefined}>
      {!shown && <h1 className="sr-only">Ask about David’s work</h1>}
      <div className={q.length > 90 ? 'head ask-head long' : 'head ask-head'}>
        {/* the headline is the field; asked, it becomes the question */}
        <label className="sr-only" htmlFor="ask-field">Ask me anything</label>
        <textarea id="ask-field" ref={field} className="ask-field" data-hidden={shown ? '' : undefined} rows={1} value={text} maxLength={MAX}
          placeholder="Ask me anything" enterKeyHint="send" autoComplete="off" autoCapitalize="sentences" spellCheck={false}
          tabIndex={shown ? -1 : 0}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return;
            e.preventDefault();
            if (!e.repeat) submit();
          }} />
        {!shown && !text && !focus && <i className="ask-caret" aria-hidden="true" />}
        {shown && (
          /* the question is still the field: hover says so, a click or a
             letter starts the next one, and once answered a caret waits after it */
          <h1 className="ask-q" key={shown.q.id} onClick={() => edit(false)}>
            <span className="sr-only">You asked, </span>
            {words.map((w, i) => <Fragment key={i}><span className={still ? 'w done' : 'w'} style={{ '--i': i } as React.CSSProperties}>{w}{i === words.length - 1 && done && <i className="ask-caret after" aria-hidden="true" />}</span>{i < words.length - 1 && ' '}</Fragment>)}
          </h1>
        )}
      </div>

      {shown ? (
        <div className="ask-shown" key={shown.q.id}>
          <div className="ask-actions">
            <button onClick={() => edit(false)}>Edit question</button>
            <button onClick={clear}><Icon name={live ? 'stop' : 'fresh'} />{live ? 'Stop and clear' : 'Ask another'}</button>
          </div>
          {shown.a && <Answer m={shown.a} last />}
        </div>
      ) : text.trim() ? (
        <div className="ask-actions"><button onClick={submit}>Ask<Icon name="up" /></button></div>
      ) : fading?.a ? (
        <div className="ask-shown ask-fading" aria-hidden="true"><Answer m={fading.a} last /></div>
      ) : (
        <div className={`ask-try ${still ? 'w done' : 'w'}`} style={{ '--i': 4 } as React.CSSProperties}>
        <p>
          Try {tries.map(([label, ask], i) => (
            <Fragment key={label}>
              <button onClick={() => send(ask)}>{label}</button>
              {i < tries.length - 2 ? ', ' : i === tries.length - 2 ? ' or ' : '.'}
            </Fragment>
          ))}
        </p>
        </div>
      )}

      <p className="ask-note">
        <a href="/privacy/">Chats are saved</a>. AI answers can be wrong.
        {!!msgs.length && !live && !leaving && <> <button onClick={fresh}>Start a new chat</button></>}
      </p>
      <p className="sr-only" aria-live="polite">{spoken}</p>
    </div>
  );
}
