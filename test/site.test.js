import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { projects } from '../scripts/projects.mjs';

const origin = 'https://brettjamesonline.com';
const home = readFileSync('dist/index.html', 'utf8');

test('every carousel slide has one sharing page', () => {
  const slides = [...home.matchAll(/data-project="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(slides, projects.map(project => project.slug));
});

for (const project of projects) {
  test(`${project.title} has static link metadata, a 1200×630 PNG and root-relative assets`, () => {
    const path = `/projects/${project.slug}/`;
    const html = readFileSync(`dist${path}index.html`, 'utf8');
    const image = `/share/${project.slug}.png`;
    assert.equal(html.match(/property="og:image"/g)?.length, 1);
    assert.doesNotMatch(html, /social-preview\.png/);
    assert.ok(html.includes(`<link rel="canonical" href="${origin}${path}">`));
    assert.ok(html.includes(`property="og:url" content="${origin}${path}"`));
    assert.ok(html.includes(`property="og:title" content="${project.title} · Brett James"`));
    assert.ok(html.includes(`property="og:description" content="${project.description}"`));
    assert.ok(html.includes(`property="og:image" content="${origin}${image}"`));
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
    assert.ok(html.includes(`name="twitter:image" content="${origin}${image}"`));
    assert.doesNotMatch(html, /(?:src|href)="\.\//);
    const png = readFileSync('dist' + image);
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
  });
}

test('the downloadable contact uses CRLF, the public site and both public profiles', () => {
  const vcf = readFileSync('dist/brett-james.vcf', 'utf8');
  assert.ok(home.includes('href="/brett-james.vcf"'));
  assert.ok(vcf.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\nN:James;Brett;;;\r\nFN:Brett James\r\n'));
  assert.ok(vcf.endsWith('END:VCARD\r\n'));
  assert.ok(vcf.split('\r\n').every(line => !line.includes('\n') && Buffer.byteLength(line) <= 75));
  assert.ok(vcf.includes(`URL:${origin}/\r\n`));
  for (const [, url] of home.matchAll(/<a class="action[^"]*" href="(https:[^"]+)">(?:LinkedIn|GitHub)<\/a>/g)) {
    assert.ok(vcf.includes('URL:' + url + '\r\n'));
  }
});

test('home keeps the portfolio preview and root canonical URL', () => {
  assert.ok(home.includes(`property="og:image" content="${origin}/social-preview.png"`));
  assert.ok(home.includes(`<link rel="canonical" href="${origin}/">`));
  assert.ok(readFileSync('dist/social-preview.png').length > 0);
});
