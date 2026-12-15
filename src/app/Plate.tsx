import { useEffect, useLayoutEffect, useRef } from 'react';
import { Screen } from './Screen';
import { TONES, toneOf } from './tones';
import { quick, type Project } from './lib';

export function Plate({ p, eager }: { p: Project; eager?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    if (quick.back || (r.top < innerHeight && r.bottom > 0)) el.classList.add('seen');
  }, [p.slug]);
  useEffect(() => {
    /* it comes up into place the first time it is seen */
    const el = ref.current!;
    const eye = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('seen'); eye.disconnect(); } }, { threshold: 0.12 });
    eye.observe(el);
    return () => eye.disconnect();
  }, []);
  const alt = `${p.name}, ${p.alt}`;
  return (
    <div className="slot">
      <div className="plate" ref={ref} style={tint(p.slug)}>
        <i className="field" aria-hidden="true" />
        <div className="window"><Screen m={p.screen} alt={alt} eager={eager} /></div>
      </div>
    </div>
  );
}

/* the project's colours, light and dark */
const tint = (slug: string) => {
  const [l, d] = TONES[toneOf(slug)];
  return Object.fromEntries(['--b', '--r1', '--r2'].map((n, i) => [n, `light-dark(${l[i]}, ${d[i]})`])) as React.CSSProperties;
};
