// Maakt de map www/ voor de iOS-app uit ../app:
// - kopieert index.html, blocks.json en iconen
// - vervangt Google Fonts door lettertypen die in de app zitten (werkt offline, geen verzoeken naar Google)
// - laat de service worker weg (niet nodig in de app)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const hier = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(hier, '..');
const app = path.resolve(root, '..', 'app');
const www = path.join(root, 'www');

fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'fonts'), { recursive: true });

for (const f of ['blocks.json', 'icon-180.png', 'icon-192.png', 'icon-512.png']) {
  fs.copyFileSync(path.join(app, f), path.join(www, f));
}

// lettertypen (alleen de 'latin'-set: bevat alle Spaanse en Nederlandse tekens)
const fonts = [['inter', 'Inter', 400], ['inter', 'Inter', 600], ['outfit', 'Outfit', 500], ['outfit', 'Outfit', 700]];
let css = '';
for (const [pkg, fam, w] of fonts) {
  const file = `${pkg}-latin-${w}-normal.woff2`;
  fs.copyFileSync(path.join(root, 'node_modules', '@fontsource', pkg, 'files', file), path.join(www, 'fonts', file));
  css += `@font-face{font-family:'${fam}';font-style:normal;font-display:swap;font-weight:${w};src:url(fonts/${file}) format('woff2')}\n`;
}
fs.writeFileSync(path.join(www, 'fonts.css'), css);

let html = fs.readFileSync(path.join(app, 'index.html'), 'utf8');
const voor = html.length;
html = html
  .replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/, '')
  .replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="fonts.css">')
  .replace(/<link rel="manifest"[^>]*>\s*/, '');
if (html.includes('fonts.googleapis.com')) throw new Error('Google Fonts-link niet vervangen: controleer index.html');
fs.writeFileSync(path.join(www, 'index.html'), html);
console.log(`www klaar: index.html (${Math.round(html.length / 1024)} kB, was ${Math.round(voor / 1024)} kB), blocks.json, ${fonts.length} lettertypen`);
