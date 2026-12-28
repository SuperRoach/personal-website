// Override the homepage metadata in real HTML documents so link readers
// don't need JavaScript. Keep the same artwork dimensions and card format.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { projects } from './projects.mjs';

const origin = 'https://brettjamesonline.com';
const page = readFileSync('dist/index.html', 'utf8');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

for (const project of projects) {
  const path = `/projects/${project.slug}/`;
  const title = escape(`${project.title} · Brett James`);
  const description = escape(project.description);
  const image = `${origin}/share/${project.slug}.png`;
  const alt = escape(project.alt);
  const metadata = {
    description,
    'og:url': origin + path,
    'og:title': title,
    'og:description': description,
    'og:image': image,
    'og:image:alt': alt,
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
    'twitter:image:alt': alt,
  };
  const html = page.replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${origin}${path}">`)
    .replace(/<meta (name|property)="([^"]+)" content="[^"]*">/g, (tag, type, key) =>
      Object.hasOwn(metadata, key) ? `<meta ${type}="${key}" content="${metadata[key]}">` : tag);
  mkdirSync(`dist${path}`, { recursive: true });
  writeFileSync(`dist${path}index.html`, html);
}
