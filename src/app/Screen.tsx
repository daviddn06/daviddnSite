/* What a project's window shows: the whole screen of the real product,
   doing something where there is something to do. Everything plays only
   while it is seen, and holds still when motion is turned down. */
import { useEffect, useRef, useState } from 'react';
import { animate, useInView, useScroll, useSpring, useTransform, motion } from 'motion/react';
import { useStill } from './lib';

type S = Record<string, any>;
export const set = (m: S) => `${m.small} 800w, ${m.src} 1600w`;
export const SIZES = '(min-width: 900px) 62vw, 92vw';
/* a picture shows once it has fully arrived, out of a soft blur, never drawn half way */
const ready = (el: HTMLImageElement | null) => { if (el && el.complete && el.naturalWidth) el.dataset.ready = ''; };
const Img = ({ m, alt, eager, ...rest }: { m: S; alt: string; eager?: boolean } & Record<string, any>) => (
  <img ref={ready} onLoad={(e) => { e.currentTarget.dataset.ready = ''; }} src={m.src} srcSet={set(m)} sizes={SIZES} width={m.w} height={m.h} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} {...rest} />
);

export function Film({ m, alt, eager }: { m: S; alt: string; eager?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const still = useStill();
  const seen = useInView(ref, { amount: 0.3 });
  useEffect(() => {
    const v = ref.current!;
    if (seen && !still) v.play().catch(() => {}); else v.pause();
  }, [seen, still]);
  return <video ref={ref} src={m.src} poster={m.poster} width={m.w} height={m.h} muted loop playsInline preload={eager ? 'auto' : 'metadata'} controls={still} aria-label={alt} />;
}

/* A lead is picked up from New Inquiry and set down under Contacted. The
   board before, the board with a place kept for it, and the card itself
   are all captures of the app. Places are in the app's own pixels. */
const A = { x: 273, y: 457 }, B = { x: 494.6, y: 589 }, CARD = { w: 192, h: 124 };
const pc = (v: number, of: number) => `${(v / of) * 100}%`;
function Board({ m, alt, eager }: { m: S; alt: string; eager?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useStill();
  const seen = useInView(ref, { amount: 0.55 });
  useEffect(() => {
    if (!seen || still) return;
    const el = ref.current!, $ = (s: string) => el.querySelector<HTMLElement>(s)!;
    const gap = $('.gap'), card = $('.card'), after = $('.card .after');
    let on = true;
    const run: { stop: () => void }[] = [];
    const go = (v: Parameters<typeof animate>) => { const a = (animate as any)(...v); run.push(a); return a as Promise<void>; };
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const place = (t: number) => {
      /* across, and a little down */
      const ex = 1 - (1 - t) ** 2.2, ey = 1 - (1 - t) ** 1.6;
      card.style.left = pc(A.x + (B.x - A.x) * ex, 1440); card.style.top = pc(A.y + (B.y - A.y) * ey , 900);
    };
    (async () => {
      while (on) {
        gap.style.opacity = '0'; after.style.opacity = '0'; card.style.opacity = '0'; card.style.transform = ''; place(0);
        await wait(1500); if (!on) return;
        card.style.opacity = '1';
        await go([card, { transform: ['scale(1)', 'scale(1.04)'], boxShadow: ['0 0 0 rgb(40 10 60 / 0)', '0 10px 24px rgb(40 10 60 / 0.22)'] }, { duration: 0.32, ease: [0.2, 0, 0, 1] }] as any); if (!on) return;
        go([gap, { opacity: [0, 1] }, { duration: 0.3, delay: 0.12, ease: 'linear' }] as any);
        await go([0, 1, { duration: 0.85, ease: [0.5, 0, 0.2, 1], onUpdate: place }] as any); if (!on) return;
        go([after, { opacity: [0, 1] }, { duration: 0.2, delay: 0.1 }] as any);
        await go([card, { transform: ['scale(1.04)', 'scale(1)'], boxShadow: ['0 10px 24px rgb(40 10 60 / 0.22)', '0 0 0 rgb(40 10 60 / 0)'] }, { duration: 0.4, ease: [0.22, 1, 0.36, 1] }] as any); if (!on) return;
        await wait(3600); if (!on) return;
        go([card, { opacity: [1, 0] }, { duration: 0.16 }] as any);
        await go([gap, { opacity: [1, 0] }, { duration: 0.16 }] as any);
      }
    })();
    return () => { on = false; run.forEach((a) => a.stop()); gap.style.opacity = '0'; card.style.opacity = '0'; };
  }, [seen, still]);
  return (
    <div className="board" ref={ref}>
      <Img m={m} alt={alt} eager={eager} />
      <Img m={m.gap} alt="" className="gap" eager={eager} />
      <span className="card" style={{ left: pc(A.x, 1440), top: pc(A.y, 900), width: pc(CARD.w, 1440), height: pc(CARD.h, 900) }}>
        <img src={m.card} alt="" draggable={false} /><img className="after" src={m.cardAfter} alt="" draggable={false} />
      </span>
    </div>
  );
}

/* A few screens of one app, one after another. */
function Walk({ m, alt, eager }: { m: S; alt: string; eager?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useStill();
  const seen = useInView(ref, { amount: 0.4 });
  const [i, to] = useState(0);
  useEffect(() => {
    if (!seen || still) return;
    const t = setInterval(() => to((n) => (n + 1) % m.items.length), 3400);
    return () => clearInterval(t);
  }, [seen, still]);
  return (
    <div className="walk" ref={ref}>
      {m.items.map((s: S, k: number) => <Img key={k} m={s} alt={k === 0 ? alt : ''} eager={eager} className={k === i ? 'now' : ''} />)}
    </div>
  );
}

/* A page that scrolls inside its window as you scroll past it. */
function Scroll({ m, alt, eager }: { m: S; alt: string; eager?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useStill();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.55', 'end 0.1'] });
  const far = -(1 - (m.w * 0.625) / m.h) * 100;
  const y = useSpring(useTransform(scrollYProgress, [0, 1], [0, far]), { stiffness: 120, damping: 28 });
  const move = useTransform(y, (v) => `translateY(${v}%)`);
  return <div className="scroll" ref={ref}><motion.div style={still ? undefined : { transform: move }}><Img m={m} alt={alt} eager={eager} /></motion.div></div>;
}

export function Screen({ m, alt, eager = false }: { m: S; alt: string; eager?: boolean }) {
  switch (m.type) {
    case 'video': return <Film m={m} alt={alt} eager={eager} />;
    case 'board': return <Board m={m} alt={alt} eager={eager} />;
    case 'walk': return <Walk m={m} alt={alt} eager={eager} />;
    case 'scroll': return <Scroll m={m} alt={alt} eager={eager} />;
    default: return <Img m={m} alt={alt} eager={eager} />;
  }
}
