/* Public project index and the media shown on Work and Ask. */
const img = (slug, name, w, h, caption = '', device = '') => ({
  type: 'image',
  src: `/work/${slug}/${name}-1600.webp`,
  small: `/work/${slug}/${name}-800.webp`,
  w, h, caption, device,
});

const vid = (slug, name, w, h, caption = '', device = '') => ({
  type: 'video',
  src: `/work/${slug}/${name}.mp4`,
  poster: `/work/${slug}/${name}-poster.webp`,
  w, h, caption, device,
});

const wide = (name, caption) => img('shosoft', name, 1600, 1000, caption);
const walk = (...items) => ({ type: 'walk', items });
const board = () => ({
  ...wide('wide-sales'), type: 'board', gap: wide('wide-sales-gap'),
  card: '/work/shosoft/wide-card.webp', cardAfter: '/work/shosoft/wide-card-after.webp',
});

/* ShoSoft AI, May 2026 to now. */
const shosoft = [
  {
    slug: 'shosoft-sales',
    name: 'Sales board',
    of: 'ShoSoft AI',
    role: 'Design and build',
    when: 'Nov 2026',
    line: 'Every inquiry a venue gets, from the first message to a booked event.',
    url: 'https://shosoft.ai',
    screen: board(),
    alt: 'a lead moving across the sales board',
  },
  {
    slug: 'shosoft-onboarding',
    name: 'AI onboarding',
    of: 'ShoSoft AI',
    role: 'Design and build',
    when: 'May 2026 to now',
    line: 'A private preview of venue setup from a single link.',
    url: 'https://shosoft.ai',
    screen: vid('shosoft', 'ai-onboarding-flow', 1440, 900),
    alt: 'a venue filling itself in',
  },
  {
    slug: 'shosoft-app',
    name: 'The app',
    of: 'ShoSoft AI',
    role: 'Design and front end',
    when: 'Jul 2026 to now',
    line: 'A calmer app for the people running the event.',
    url: 'https://shosoft.ai',
    screen: walk(wide('wide-overview'), img('shosoft', 'v4-event', 1600, 1000), wide('wide-calendar')),
    alt: 'the overview, an event and the calendar',
  },
  {
    slug: 'shosoft-site',
    name: 'Marketing site',
    of: 'ShoSoft AI',
    role: 'Design and build',
    when: 'Jul 2026 to now',
    line: '120 pages that show the real product, live at shosoft.ai.',
    url: 'https://shosoft.ai',
    screen: { ...img('shosoft', 'wide-site', 1600, 3222), type: 'scroll' },
    alt: 'the home page of shosoft.ai',
  },
];

/* Reve AI, June to July 2026. */
const reveWork = [
  {
    slug: 'reve-internal',
    name: 'Storytelling',
    of: 'Reve AI',
    role: 'Design and build',
    when: 'Jun 2026 to Jul 2026',
    line: 'Social listening for every launch, with an AI that reads the week. Shown with sample data.',
    url: 'https://reve.com',
    screen: img('reve', 'v4-copilot', 1600, 1000),
    alt: 'the Listening page with the assistant reading the week, with sample data',
  },  {
    slug: 'reve-launches',
    name: 'Launch pages',
    of: 'Reve AI',
    role: 'Design and build',
    when: 'Jun 2026 to Jul 2026',
    line: 'Pages and films for Reve 2.0, the API and two campaigns.',
    url: 'https://reve.com',
    screen: img('reve', 'keep-creating-hero', 1600, 1200),
    alt: 'the Keep Creating campaign page',
  },

  {
    slug: 'reve-campus',
    name: 'Campus leaders',
    of: 'Reve AI',
    role: 'Design, build and co-lead',
    when: 'Jun 2026 to Jul 2026',
    line: 'A student program and the hub it runs on.',
    url: 'https://reve.com',
    screen: vid('reve', 'hq-card-ceremony', 1040, 650),
    alt: 'a campus leader opening a welcome card',
  },
];

/* Wedge Studio. */
const studio = [
  {
    slug: 'wedge',
    name: 'Wedge Studio',
    role: 'Founder',
    when: 'Since high school, expanded in 2026',
    line: 'My studio for websites, web apps and internal tools.',
    url: 'https://wedgestudio.dev',
    screen: img('wedge', 'now-home', 1600, 1000),
    alt: "the studio’s home page",
  },
];

/* Things David founded or built. */
const projects = [
  {
    slug: 'sightpane',
    name: 'Sightpane',
    role: 'Founder',
    when: 'Oct 2026 to now',
    line: 'The client portal for teams that build for clients.',
    url: 'https://sightpane.com',
    screen: vid('sightpane', 'request-split', 1440, 900),
    alt: 'one message becoming three requests',
  },
  {
    slug: 'vecka',
    name: 'Vecka',
    role: 'Founder',
    when: 'Jul 2026 to now',
    line: 'Your tasks and calendar, with an agent that asks first.',
    url: 'https://vecka.ai',
    screen: img('vecka', 'now-split', 1600, 1000),
    alt: 'tasks and calendar, side by side',
  },
  {
    slug: 'handoff',
    name: 'Handoff',
    role: 'Co-founder',
    when: 'Mar 2026 to now',
    line: 'Student subleases that show what you save.',
    url: 'https://handofflease.com',
    screen: vid('handoff', 'browse-map', 1600, 1000),
    alt: 'browsing subleases on a map',
  },
];

/* Earlier ventures, from high school and the first years of college. */
export const earlier = [];

export const groups = [
  {
    slug: 'shosoft', name: 'ShoSoft AI', role: 'Head of Product', when: 'May 2026 to now',
    line: 'Software for independent venues that run 30 to 300 events a year.',
    url: 'https://shosoft.ai',
    items: shosoft,
  },
  {
    slug: 'reve', name: 'Reve AI', role: 'Growth Engineer', when: 'Jun 2026 to Jul 2026',
    line: 'An image model you can direct.',
    url: 'https://reve.com',
    items: reveWork,
  },
];
/* The Projects page. */
export const own = [...projects, ...studio];

export const companies = groups;
export const all = [...shosoft, ...reveWork, ...own, ...earlier];

/* "2026", "2021 to 2025" */
export const years = (p) => {
  const y = [...new Set(p.when.match(/20\d\d/g))];
  return / to now$/.test(p.when) ? `${y[0]} to now` : y.join(' to ');
};

/* Every file a page references, used to prune unused media from the build. */
export const mediaFiles = () => {
  const out = new Set();
  const add = (m) => {
    if (!m) return;
    if (typeof m !== 'object' || !m.type) return;
    if (m.type === 'pair' || m.type === 'walk') return m.items.forEach(add);
    if (m.type === 'board') { add(m.gap); out.add(m.card); out.add(m.cardAfter); }
    if (m.type === 'compare') { add(m.before); add(m.after); return; }
    for (const k of ['src', 'small', 'poster']) if (m[k]) out.add(m[k]);
  };
  for (const p of all) add(p.screen);
  return out;
};
