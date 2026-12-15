/* What every part of the app shares: where pages are, how things move. */
import { createContext, useContext, useEffect, useState } from 'react';
import { all, companies, groups, own } from '../data/work.js';

/* one way for things to settle, used everywhere */
export const EASE = [0.22, 1, 0.36, 1] as const;

export type Project = Record<string, any>;
export const bySlug = (s: string): Project | undefined => [...all, ...companies].find((p: Project) => p.slug === s);

export const clean = (p: string) => (p.endsWith('/') || p.endsWith('.html') ? p : `${p}/`);
export const slugOf = (path: string) => path.match(/^\/projects\/([^/]+)\//)?.[1];

/* Which navigation item owns this page. */
export const homeOf = (path: string): 'work' | 'ask' | null => {
  if (path === '/') return 'work';
  if (path === '/projects/') return 'work';
  if (path === '/ask/' || path === '/privacy/') return 'ask';
  const s = slugOf(path);
  return s && bySlug(s) ? 'work' : null;
};

export const robots = (path: string) => path === '/404.html' || slugOf(path) ? 'noindex' : 'index, follow';

export const meta = (path: string): { title: string; description: string } => {
  const p = slugOf(path) && bySlug(slugOf(path)!);
  if (p) return { title: `${p.name}${p.of ? `, ${p.of}` : ''}, David Nguyen`, description: 'Coming soon.' };
  switch (path) {
    case '/': return { title: 'David Nguyen, product designer', description: 'David Nguyen designs, builds and ships products. Head of Product at ShoSoft AI, founder of Wedge Studio.' };
    case '/projects/': return { title: 'Projects, David Nguyen', description: 'Products David Nguyen started. Sightpane, Vecka, Handoff and Wedge Studio.' };
    case '/ask/': return { title: 'Ask me anything, David Nguyen', description: 'Ask about David Nguyen’s design work, projects and experience. Get an AI answer based on his portfolio.' };
    case '/cv/': return { title: 'Resume, David Nguyen', description: "David Nguyen’s resume." };
    case '/privacy/': return { title: 'Privacy, David Nguyen', description: 'What daviddn.dev keeps about visits and chats.' };
    default: return { title: 'Not found, David Nguyen', description: 'This page does not exist.' };
  }
};
export { groups, own };

export type Go = (to: string, o?: { push?: boolean; y?: number }) => void;
export const Nav = createContext<{ go: Go; path: string }>({ go: () => {}, path: '/' });
export const useNav = () => useContext(Nav);

/* true while a page is being returned to (back or forward): it should be
   there already, as it was left, with nothing coming in again */
export const quick = { back: false };
/* the page this one was reached from, inside the site, if any */
export const trail = { from: '' };

/* the page's scrolling, eased when the smooth scroller is on */
export const scroller: { lenis: any } = { lenis: null };
export function jump(y: number) {
  scrollTo({ top: y, behavior: 'instant' });
  /* Lenis still holds the old page's height until its observer catches up,
     and would clamp the return to it */
  scroller.lenis?.resize();
  scroller.lenis?.scrollTo(y, { immediate: true, force: true });
}
export function glide(to: number | Element) {
  if (scroller.lenis) return scroller.lenis.scrollTo(to, { offset: typeof to === 'number' ? 0 : -48, duration: 1.1 });
  if (typeof to === 'number') scrollTo({ top: to, behavior: isStill() ? 'auto' : 'smooth' });
  else to.scrollIntoView({ behavior: isStill() ? 'auto' : 'smooth' });
}

export const isStill = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const useStill = () => {
  const [s, set] = useState(false);
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)');
    const f = () => set(q.matches);
    f(); q.addEventListener('change', f);
    return () => q.removeEventListener('change', f);
  }, []);
  return s;
};
