/* Check the files Caddy will actually serve, after pruning and compression. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'parse5';
import { all, companies, mediaFiles } from '../src/data/work.js';

const origin = 'https://daviddn.dev';
const read = path => readFileSync(join('dist', path), 'utf8');
const sitemap = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const pages = [];
const files = new Set(mediaFiles());
const projectPaths = new Set([...companies, ...all].map(p => '/projects/' + p.slug + '/'));
const anchors = [];
const ids = new Map();

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
}

for (const file of readdirSync('dist', { recursive: true }).filter(f => f.endsWith('.html'))) {
  const page = new URL('/' + file.replace(/index\.html$/, ''), origin);
  const doc = [...elements(parse(read(file)))];
  const attr = (tag, key, value, field) => doc.find(n => n.tagName === tag &&
    n.attrs.some(a => a.name === key && a.value === value))?.attrs.find(a => a.name === field)?.value;
  const meta = name => attr('meta', name.startsWith('og:') ? 'property' : 'name', name, 'content');
  if (projectPaths.delete(page.pathname)) {
    assert.equal(meta('robots'), 'noindex', file);
    assert.ok(doc.some(n => n.tagName === 'p' && n.childNodes.some(c => c.value === 'Coming soon.')), file);
  }
  if (meta('robots') !== 'noindex') {
    pages.push(page.href);
    assert.equal(attr('link', 'rel', 'canonical', 'href'), page.href, file);
    assert.equal(meta('og:url'), page.href, file);
    assert.ok(meta('description') && meta('og:title') && meta('og:image'), file);
    assert.equal(doc.filter(n => n.tagName === 'h1').length, 1, file);
  }
  const localIds = new Set();
  ids.set(page.pathname, localIds);
  for (const n of doc) {
    for (const {name, value} of n.attrs) {
      if (name === 'id') localIds.add(value);
      const refs = name === 'srcset' ? value.split(',').map(v => v.trim().split(/\s+/)[0])
        : ['src', 'href', 'poster', 'component-url', 'renderer-url'].includes(name) ? [value] : [];
      for (const ref of refs) {
        const url = new URL(ref, page);
        if (url.origin !== origin || url.pathname === '/a/t.js') continue;
        files.add(url.pathname);
        if (url.hash) anchors.push([file, url]);
      }
    }
  }
  if (meta('og:image')) files.add(new URL(meta('og:image')).pathname);
}
assert.equal(projectPaths.size, 0, 'Missing company or project pages');
assert.deepEqual(pages.sort(), sitemap.sort(), 'Sitemap must match the indexable pages');
assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
for (const path of files) {
  const file = join('dist', decodeURIComponent(path), path.endsWith('/') ? 'index.html' : '');
  assert.ok(statSync(file, { throwIfNoEntry: false })?.size, 'Missing or empty file ' + file);
}
for (const [file, url] of anchors) {
  assert.ok(ids.get(url.pathname)?.has(decodeURIComponent(url.hash.slice(1))), file + ' links to missing ' + url.href);
}
console.log(`Verified ${pages.length} indexable pages, ${files.size} local targets and ${anchors.length} anchors.`);
