// Optional artwork refresh, run with Inkscape and Liberation Sans installed.
// PNGs live in public/ so normal Vite and Netlify builds need no graphics tools.
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync } from 'node:fs';
import { projects } from './projects.mjs';

const artwork = (name, width, height) => readFileSync(name, 'utf8')
  .replace('<svg ', `<svg width="${width}" height="${height}" `);

mkdirSync('public/share', { recursive: true });
for (const { slug, title, caption, artwork: file, background } of projects) {
  const words = title.split(' ');
  const heading = words.map((word, i) =>
    `<text x="59" y="${words.length > 1 ? 260 + i * 103 : 332}">${word}${i === words.length - 1 ? '<tspan fill="#2436b8">.</tspan>' : ''}</text>`
  ).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"
      font-family="Liberation Sans" font-weight="700" fill="#191919">
    <defs>
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M0 40V0h40" fill="none" stroke="${slug === 'pliant' ? '#d4edb0' : '#191919'}" opacity=".27" stroke-width="1.6"/>
      </pattern>
    </defs>
    <rect width="1200" height="630" fill="#f5f0e5"/>
    <g transform="translate(64 63)">${artwork('planet.svg', 54, 54)}</g>
    <text x="134" y="102" font-size="36" letter-spacing="-1.5">Brett James</text>
    <g font-size="${words.length > 1 ? 113 : 160}" letter-spacing="-7">${heading}</g>
    <g font-size="44" font-weight="400" letter-spacing="-1.3">
      <text x="64" y="480">${caption[0]}</text>
      <text x="64" y="530">${caption[1]}</text>
    </g>
    <rect x="610" y="69" width="538" height="516" rx="20"/>
    <rect x="599" y="57" width="538" height="516" rx="20" fill="${background}"/>
    <rect x="599" y="57" width="538" height="516" rx="20" fill="url(#grid)" stroke="#191919" stroke-width="3"/>
    <g transform="translate(606 114)">${artwork(file, 524, 402)}</g>
  </svg>`;
  execFileSync('inkscape', ['--pipe', '--export-type=png', '--export-filename=public/share/' + slug + '.png'], { input: svg });
}
