// Builds the whole site with unusual content, to show that the layout code does not break. Run: npm run test:variants
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { emptyData } from '../src/schema/rules.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const real = JSON.parse(fs.readFileSync(path.join(root, 'content/portfolio.json'), 'utf8'));
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-'));
const many = (list, n) => Array.from({ length: n }, (_, i) => ({ ...list[i % list.length], id: `${list[i % list.length].id}-${i + 1}` }));
const long = 'An extraordinarily long title about an inter-university engineering olympiad with a very-long-unbroken-compoundwordthatgoesonandon';

const empty = emptyData(real.updated);
empty.person = { name: 'A Person', tagline: 'Short line.', email: 'a@example.com' };
empty.site = { url: 'https://example.com' };

const one = structuredClone(real);
for (const key of Object.keys(one)) if (Array.isArray(one[key])) one[key] = one[key].slice(0, 1);

const fifty = structuredClone(real);
for (const key of ['achievements', 'projects', 'journey', 'links']) fifty[key] = many(real[key], 50);

const full = structuredClone(real);
full.achievements[0].title = long;
full.projects[0] = {
  ...full.projects[0], title: long, year: '2025', role: 'Builder', type: 'Robotics', problem: 'P', built: 'B', wentWrong: 'W', result: 'R', next: 'N',
  photos: [{ file: 'portrait.webp', caption: 'One' }, { file: 'portrait.webp' }], compare: { before: 'portrait.webp', after: 'portrait.webp' },
  video: 'https://youtu.be/Ehj430Phkn0', code: 'https://example.com/code', featured: true,
};
full.achievements[1].certificate = 'portrait.webp';
full.talks = [{ id: 'a-talk', title: long, date: '2026-01', event: 'E', summary: 'S', video: 'https://youtu.be/Ehj430Phkn0' }];
full.research = [{ id: 'a-study', title: 'A study', summary: 'S', method: 'M', link: 'https://example.com' }];
full.videos = [{ id: 'a-video', title: 'A video', url: 'https://youtu.be/Ehj430Phkn0', compare: { before: 'portrait.webp', after: 'portrait.webp' } }];
full.experience = [{ id: 'a-job', title: 'Mentor', place: 'Club', detail: 'D' }];
full.more = [{ id: 'volunteering', heading: 'Volunteering', entries: [{ title: 'Helper', detail: 'D', date: '2025', link: 'https://example.com' }] }];
full.site.formEndpoint = 'https://example.com/form';
full.site.logo = 'portrait.webp';
full.person.videoCover = 'portrait.webp';
full.journey[0].links = ['projects/not-there', 'participation/wice-2026'];
full.profiles.find((p) => p.network === 'beecrowd').solved = 200;

const cases = [
  { name: 'empty sections', data: empty, expect: { files: ['index.html', 'about/index.html', '404.html'], has: { 'resume/index.html': /class="paper/ } } },
  { name: 'one of everything', data: one, expect: { files: ['work/pen-plotter/index.html'], has: { 'resume/index.html': /url=https:\/\/arghyadeb\.cv/ } } },
  { name: 'fifty entries', data: fifty, expect: { files: ['work/pen-plotter-1/index.html'] } },
  { name: 'every field and very long titles', data: full, expect: { files: ['talks/index.html', 'research/index.html', 'videos/index.html'] } },
  { name: 'broken file', data: '{ "version": 2,', fails: /could not be read/ },
  { name: 'misspelled field', data: { ...real, projects: [{ id: 'x', titel: 'X' }] }, fails: /unknown field "titel"/ },
  { name: 'missing picture', data: { ...real, person: { ...real.person, photo: 'nope.webp' } }, fails: /not in content\/images/ },
];

let failed = 0;
for (const [i, c] of cases.entries()) {
  const content = path.join(work, String(i), 'content');
  const out = path.join(work, String(i), 'dist');
  fs.cpSync(path.join(root, 'content/images'), path.join(content, 'images'), { recursive: true });
  fs.writeFileSync(path.join(content, 'portfolio.json'), typeof c.data === 'string' ? c.data : JSON.stringify(c.data));
  const run = spawnSync(process.execPath, [path.join(root, 'node_modules/astro/bin/astro.mjs'), 'build'], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, PORTFOLIO_CONTENT_DIR: content, PORTFOLIO_OUT_DIR: out, PORTFOLIO_OFFLINE: '1' },
  });
  const output = `${run.stdout}${run.stderr}`;
  const problems = [];
  if (c.fails) {
    if (run.status === 0) problems.push('the build should have stopped');
    else if (!c.fails.test(output)) problems.push(`the message does not say why:\n${output.slice(-600)}`);
  } else if (run.status !== 0) problems.push(output.slice(-1200));
  else {
    for (const file of c.expect.files) if (!fs.existsSync(path.join(out, file))) problems.push(`${file} was not built`);
    for (const [file, words] of Object.entries(c.expect.has ?? {})) if (!words.test(fs.readFileSync(path.join(out, file), 'utf8'))) problems.push(`${file} does not have ${words}`);
  }
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${c.name}`);
  for (const p of problems) console.log(`     ${p}`);
  failed += problems.length ? 1 : 0;
  if (process.env.KEEP_VARIANTS) console.log(`     ${out}`);
}
if (!process.env.KEEP_VARIANTS) fs.rmSync(work, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
