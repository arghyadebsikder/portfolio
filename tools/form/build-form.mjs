// Makes tools/portfolio-form.html: one file that opens by double-click, with the site's own rules inside.
// Run "npm run form" after changing src/schema/rules.mjs, template.html or form.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

const rules = read(path.join(root, 'src/schema/rules.mjs')).replace(/^export /gm, '');
const data = JSON.parse(read(path.join(root, 'content/portfolio.json')));
const safe = JSON.stringify(data).replace(/</g, '\\u003c');

const html = read(path.join(here, 'template.html'))
  .replace('/*__RULES__*/', () => rules)
  .replace('/*__DATA__*/null', () => safe)
  .replace('/*__FORM__*/', () => read(path.join(here, 'form.js')));

fs.writeFileSync(path.join(root, 'tools/portfolio-form.html'), html);
console.log('tools/portfolio-form.html written.');
