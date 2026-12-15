/* Every page. */
import { Headline } from './Headline';
import { Plate } from './Plate';
import { Rise } from './Rise';
import { Mark } from './Mark';
import { Icon } from './Icons';
import { bySlug, groups, own, slugOf, trail, type Project } from './lib';
import { useState } from 'react';

import { years } from '../data/work.js';
import { resume } from '../data/resume.js';
import sheets from '../data/resume-pages.json';
import { Ask } from './Ask';
/* one picture on a list: a company, or a project */
export function Tile({ p, eager, mark, side, as = 'h2' }: { p: Project; eager?: boolean; mark?: boolean; side: string; as?: 'h2' | 'h3' }) {
  const H = as;
  return (
    <Rise as="li" className="tile" id={p.slug} delay={eager ? 0.05 : 0}>
      <a href={`/projects/${p.slug}/`}>
        <Plate p={p.items ? p.items[0] : p} eager={eager} />
        <span className="cap">
          {mark && <Mark slug={p.slug} />}
          <H>{p.name}</H>
          <span className="line">{p.items ? p.role : p.line}</span>
          <span className="side">{side}<Icon name="open" /></span>
        </span>
      </a>
    </Rise>
  );
}

function Work() {
  return (
    <>
      <Headline big text="David Nguyen designs, builds and ships products" soft="Head of Product at ShoSoft AI." />
      {/* the companies, then the products of his own, each under a rule */}
      <section className="group part" aria-labelledby="worked">
        <Rise as="h2" id="worked">Where I’ve worked<span>Teams I joined to design and build.</span><em>{groups.length} companies</em></Rise>
        <ul className="work">{groups.map((g: Project, k: number) => <Tile key={g.slug} p={g} eager={!k} mark side={`${g.items.length} projects`} />)}</ul>
      </section>
      <section className="group part" aria-labelledby="started">
        <Rise as="h2" id="started">Things I started<span>Products of my own, most because I needed one.</span><em>{own.length} products</em></Rise>
        <ul className="work">{own.map((p: Project) => <Tile key={p.slug} p={p} mark side={years(p)} />)}</ul>
      </section>
    </>
  );
}


function ComingSoon({ p }: { p: Project }) {
  const [from] = useState(() => trail.from === '/ask/' ? '/ask/' : '/');
  return (
    <>
      <a className="backto" href={from} onClick={e => {
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && history.state?.from === from) {
          e.preventDefault();
          history.back();
        }
      }}>
        <Icon name="back" />{from === '/' ? 'Work' : 'Ask'}
      </a>
      <Headline text={p.of ? p.of + ', ' + p.name : p.name} soft="Coming soon." />
    </>
  );
}

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;
function Resume() {
  return (
    <>
      <Headline text="Resume" />
      <Rise delay={0.1}><ul className="facts"><li><a href="/resume.pdf" download="David Nguyen Resume.pdf"><Icon name="down" />Download PDF</a></li></ul></Rise>
      {sheets.pages.map((pg, i) => (
        <Rise className="sheet" key={pg.src} delay={0.15}>
          <img src={pg.src} width={pg.w} height={pg.h} alt={`Resume, page ${i + 1}. The same text follows.`} />
          {pg.links.map((a, k) => (
            <a key={k} href={a.href} {...(a.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})} style={{ left: pct(a.x), top: pct(a.y), width: pct(a.w), height: pct(a.h) }}
              aria-label={a.href.replace(/^mailto:|^https?:\/\/(www\.)?|\/$/g, '')} />
          ))}
        </Rise>
      ))}
      <div className="sr-only">
        {resume.body.map((b: any, i: number) => (b.h ? <h2 key={i}>{b.h}</h2> : b.role ? <p key={i}>{b.role.join('. ')}</p> : <ul key={i}>{b.list.map((t: string) => <li key={t}>{t}</li>)}</ul>))}
      </div>
    </>
  );
}

function Privacy() {
  return (
    <>
      <Headline text="Privacy" />
      <div className="prose plain">
        <Rise as="p">This site counts visits with a small script of my own that runs on this domain. It notes which pages you read, for how long, what you click and where you came from, and it keeps a random id in your browser so a second visit is not counted as a new person. It also looks up which network and roughly which city a visit comes from, then throws the address away, so I never store IP addresses. Nothing it collects is sold or shared, and there are no ads or cookies. If your browser sends Do Not Track or Global Privacy Control, the script does not run at all.</Rise>
        <Rise as="p">Ask uses AI to answer questions about my work. I save questions and answers so I can read them and follow up. Please leave out anything you wouldn’t send me by email.</Rise>
        <Rise as="p">“Ask another” keeps the conversation going. “Start a new chat” clears the conversation from this tab. If you want something you sent deleted from my records too, email me at <a className="link" href="mailto:daviddn@usc.edu">daviddn@usc.edu</a> and I will remove it.</Rise>
      </div>
    </>
  );
}

const Missing = () => (
  <>
    <Headline text="There’s nothing here" soft="The page moved, or the address has a typo." />
    <div className="prose plain"><p><a className="link" href="/">Back to the work</a></p></div>
  </>
);

export function Page({ path }: { path: string }) {
  const p = slugOf(path) ? bySlug(slugOf(path)!) : undefined;
  if (p) return <ComingSoon p={p} />;
  switch (path) {
    case '/': return <Work />;
    case '/projects/': return <Work />;
    case '/ask/': return (
      <>
        <noscript>
          <div className="head">Ask about my work.</div>
          <div className="prose plain"><p>Ask needs JavaScript. You can also <a className="link" href="mailto:daviddn@usc.edu">email me</a>.</p></div>
        </noscript>
        <Ask />
      </>
    );
    case '/cv/': return <Resume />;
    case '/privacy/': return <Privacy />;
    default: return <Missing />;
  }
}
