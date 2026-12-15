import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { motion, MotionConfig } from 'motion/react';
import { Page } from './Pages';
import { askAnother, came, useAnother } from './Ask';
import { Icon } from './Icons';
import { play, setSound, soundOn, wake } from './sound';
import Lenis from 'lenis';
import { trail, Nav, clean, glide, homeOf, isStill, jump, meta, quick, robots, scroller, type Go } from './lib';

const NAV = [['work', 'Work', '/'], ['ask', 'Ask', '/ask/']] as const;
const OUT = [
  ['mail', 'Email', 'mailto:daviddn@usc.edu', 'Email'],
  ['doc', 'Resume', '/cv/', 'Resume'],
  ['linkedin', 'LinkedIn', 'https://www.linkedin.com/in/daviddn', 'LinkedIn'],
  ['github', 'GitHub', 'https://github.com/daviddn06', 'GitHub'],
] as const;
const ext = (u: string) => (u.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {});
const ROW = 32; /* one line of the menu */

function FrameLines() {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const lines = Array.from(frame.current!.querySelectorAll('b'));
    const enabled = matchMedia('(min-width: 900px) and (any-hover: hover) and (prefers-reduced-motion: no-preference)');
    let positions: number[] = [];
    let active: HTMLElement | undefined;
    const clear = () => {
      active?.style.removeProperty('--strength');
      active = undefined;
    };
    const measure = () => {
      clear();
      positions = enabled.matches ? lines.map(line => line.getBoundingClientRect().left) : [];
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !positions.length) return clear();
      const distances = positions.map(x => Math.abs(x - event.clientX));
      const distance = Math.min(...distances);
      if (distance >= 112) return clear();

      const line = lines[distances.indexOf(distance)];
      if (line !== active) clear();
      // Start at the entry point, then ease only while following the mouse.
      line.toggleAttribute('data-follow', line === active);
      active = line;
      const t = 1 - distance / 112;
      line.style.setProperty('--strength', String(t * t * (3 - 2 * t)));
      line.style.setProperty('--cursor-y', event.clientY + 'px');
    };
    measure();
    enabled.addEventListener('change', measure);
    window.addEventListener('resize', measure);
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', clear);
    window.addEventListener('blur', clear);
    return () => {
      enabled.removeEventListener('change', measure);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', clear);
      window.removeEventListener('blur', clear);
    };
  }, []);
  return <div className="air" aria-hidden="true" ref={frame}><i /><b /><b /><b /></div>;
}

export function App({ path: first }: { path: string }) {
  const [path, setPath] = useState(first);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [sound, setSoundState] = useState(true);
  const [copied, setCopied] = useState(false);
  const another = useAnother(); /* an answer is on the Ask page */
  useEffect(() => setSoundState(soundOn()), []);
  const here = useRef(first), turn = useRef(0), busy = useRef(false);
  const page = useRef<HTMLElement>(null);
  const missingPath = useRef<string | null>(null);

  const go: Go = useCallback(async (to, { push = true, y = 0 } = {}) => {
    const url = new URL(to, location.href), next = url.pathname === missingPath.current ? '/404.html' : clean(url.pathname), old = here.current;
    const still = isStill();
    if (next === old) {
      const t = url.hash && document.getElementById(url.hash.slice(1));
      if (t) {
        glide(t);
        if (t.id === 'page') t.focus({ preventScroll: true });
      } else if (push) glide(0);
      return;
    }
    // A quick click after scrolling can beat the debounced history update.
    if (push) history.replaceState({ ...history.state, y: scrollY }, '');
    const me = ++turn.current, back = !push;
    trail.from = push ? old : (history.state?.from ?? '');
    if (next === '/ask/' && old !== '/ask/') came.from = old;
    here.current = next; busy.current = true;
    const head = () => {
      const { title, description } = meta(next);
      const canonical = `https://daviddn.dev${next}`;
      document.title = title;
      document.querySelector('link[rel=canonical]')?.setAttribute('href', canonical);
      document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonical);
      document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
      document.querySelectorAll('meta[name="description"], meta[property="og:description"]').forEach(el => el.setAttribute('content', description));
      document.querySelector('meta[name="robots"]')?.setAttribute('content', robots(next));
      if (push) history.pushState({ y: 0, from: old }, '', url.pathname + url.search + url.hash);
    };
    const swap = () => {
      quick.back = back;
      document.documentElement.classList.toggle('back', back);
      flushSync(() => { setPath(next); setLeaving(null); });
      quick.back = false;
      if (back) setTimeout(() => { if (me === turn.current) document.documentElement.classList.remove('back'); }, 400);
      jump(y);
      if (url.hash) document.getElementById(url.hash.slice(1))?.scrollIntoView();
    };
    const vt = (document as any).startViewTransition?.bind(document);
    if (vt && !still) {
      play('page', { from: old, to: next });
      head();
      const t = vt(swap);
      document.documentElement.classList.toggle('vt-back', back);
      t.finished.finally(() => {
        if (me !== turn.current) return;
        document.documentElement.classList.remove('vt-back');
        busy.current = false;
        if (!page.current?.contains(document.activeElement)) page.current?.focus({ preventScroll: true });
      });
      return;
    }
    setLeaving('*');
    if (!still) await new Promise((r) => setTimeout(r, back ? 80 : 110));
    if (me !== turn.current) return;
    head();
    swap();
    play('page', { from: old, to: next });
    busy.current = false;
    page.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (first === '/404.html') missingPath.current = location.pathname;
    history.scrollRestoration = 'manual';
    const y = history.state?.y;
    if (y && !location.hash) scrollTo({ top: y, behavior: 'instant' });
    /* eased wheel scrolling, on desktops, unless motion is turned down */
    const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    const syncScroll = () => {
      scroller.lenis?.destroy();
      scroller.lenis = !motionPreference.matches && matchMedia('(pointer: fine)').matches
        ? new Lenis({ autoRaf: true, lerp: 0.1, wheelMultiplier: 0.95, anchors: false }) : null;
    };
    syncScroll();
    motionPreference.addEventListener('change', syncScroll);
    let t = 0;
    const keep = () => { clearTimeout(t); t = window.setTimeout(() => { if (!busy.current) history.replaceState({ ...history.state, y: scrollY }, ''); }, 90); };
    const pop = () => { clearTimeout(t); go(location.href, { push: false, y: history.state?.y ?? 0 }); };
    /* every link on the site goes through here */
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.('a');
      if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin || a.search || /\.\w+$/.test(a.pathname)) return;
      e.preventDefault();
      go(['/gallery/', '/about/'].includes(clean(a.pathname)) ? '/' : a.href);
    };
    const press = () => wake();
    addEventListener('scroll', keep, { passive: true }); addEventListener('popstate', pop); document.addEventListener('click', click);
    addEventListener('pointerdown', press, true); addEventListener('keydown', press, true);
    const end = () => { scroller.lenis?.destroy(); scroller.lenis = null; };
    return () => {
      motionPreference.removeEventListener('change', syncScroll);
      removeEventListener('scroll', keep); removeEventListener('popstate', pop); document.removeEventListener('click', click);
      clearTimeout(t); end(); removeEventListener('pointerdown', press, true); removeEventListener('keydown', press, true);
    };
  }, [go]);

  const home = homeOf(path), at = NAV.findIndex(([id]) => id === home);

  return (
    <MotionConfig reducedMotion="user">
      <Nav.Provider value={{ go, path }}>
        <a className="skip" href="#page">Skip to the page</a>
        <header className="rail">
          <nav className="nav" aria-label="Site">
            <motion.i className="at" aria-hidden="true" initial={false}
              animate={at < 0 ? { opacity: 0 } : { opacity: 1, y: at * ROW }}
              transition={{ y: { type: 'spring', duration: 0.5, bounce: 0 }, opacity: { duration: 0.2 } }} />
            <ul>{NAV.map(([id, label, href], i) => <li key={id}><a href={href} aria-current={i === at ? (path === href ? 'page' : 'true') : undefined}
              onClick={id === 'ask' ? (e) => { if (path === '/ask/' && another) { e.preventDefault(); askAnother(); } } : undefined}>{label}</a></li>)}</ul>
          </nav>
          <div className="reach">
            <ul>
              {OUT.map(([icon, label, href, say]) => icon === 'mail'
                /* the address copies itself, and says so */
                ? <li key={icon}><a className={copied ? 'copied' : undefined} href={href} aria-label="Email, daviddn@usc.edu. Click to copy the address." onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || !navigator.clipboard) return;
                    e.preventDefault(); e.stopPropagation();
                    navigator.clipboard.writeText(href.slice(7)).then(() => { play('copy'); setCopied(true); setTimeout(() => setCopied(false), 1600); }, () => { location.href = href; });
                  }}><span className="swap"><Icon name="mail" /><Icon name="check" /></span><span className="swap"><span>{label}</span><span aria-live="polite">{copied ? 'Copied' : ''}</span></span></a></li>
                : <li key={icon}><a href={href} aria-label={say === label ? undefined : `${say}, ${label}`} aria-current={path === href ? 'page' : undefined} {...ext(href)}><Icon name={icon} /><span>{label}</span></a></li>)}
              <li className="sound-control"><button className="mute" onClick={() => { const v = !sound; setSound(v); setSoundState(v); }} aria-pressed={sound} aria-label="Sound"><span className="sound-icons"><Icon name="sound" /><Icon name="mute" /></span><span>{sound ? 'Sound on' : 'Sound off'}</span></button></li>
            </ul>
          </div>
        </header>
        <FrameLines />
        <main className="page" id="page" ref={page} tabIndex={-1} data-leaving={leaving ? '' : undefined}>
          <div key={path}><Page path={path} /></div>
          <footer className="foot">
            <ul>{OUT.map(([icon, label, href]) => <li key={icon}><a href={href} {...ext(href)}><Icon name={icon} /><span>{label}</span></a></li>)}</ul>
          </footer>
        </main>
      </Nav.Provider>
    </MotionConfig>
  );
}
