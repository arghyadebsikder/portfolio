// The one set of rules for content/portfolio.json.
// The website checks the file with it, and tools/portfolio-form.html is generated from it,
// so the form cannot produce a file that the website refuses. Keep this file free of imports.

export const VERSION = 2;

const f = (key, label, type = 'text', extra = {}) => ({ key, label, type, ...extra });
const req = { required: true };

export const OBJECTS = [
  {
    key: 'person', label: 'About me',
    fields: [
      f('name', 'Full name', 'text', req),
      f('nameBangla', 'Name in Bangla'),
      f('tagline', 'One-line tagline', 'text', req),
      f('roles', 'What you are', 'tags', { help: 'Separate with commas. Used in search results.' }),
      f('email', 'Email', 'email', req),
      f('location', 'City and country'),
      f('university', 'University'),
      f('photo', 'Portrait', 'image', { help: 'A photo with the background removed (PNG or WebP) looks best. Plain white works too.' }),
      f('videoResume', 'Video résumé (YouTube link)', 'url'),
      f('videoCover', 'Cover picture of the video résumé', 'image', { help: 'Shown until someone presses play. A wide picture (16:9) fits best; the play button stands at the bottom right. Empty means your portrait and the title.' }),
      f('intro', 'Short introduction', 'longtext'),
      f('aboutTitle', 'Heading on the About page'),
      f('story', 'Story', 'longtext', { help: 'Leave an empty line between paragraphs.' }),
    ],
  },
  {
    key: 'site', label: 'Site settings',
    fields: [
      f('url', 'Website address', 'url', req),
      f('logo', 'Picture for the browser tab', 'image', { help: 'A square picture with a clear background works best. Empty means the face from your portrait is used.' }),
      f('cvUrl', 'Address of the CV website', 'url', { help: 'Every résumé button opens this address in a new tab. Empty means the résumé stays on the portfolio itself.' }),
      f('formEndpoint', 'Contact form service address', 'url', {
        help: 'Messages are sent through this address. For FormSubmit it is https://formsubmit.co/ajax/ followed by your email. Empty means the form opens the visitor\'s email app.',
      }),
      f('formKey', 'Contact form access key', 'text', { help: 'Only if your form service gives you a key.' }),
    ],
  },
];

export const LISTS = [
  {
    key: 'achievements', label: 'Achievements', one: 'achievement', title: 'title',
    fields: [
      f('title', 'Contest or award name', 'text', req),
      f('result', 'Result', 'text', { ...req, help: 'For example 1st, 2nd, Finalist.' }),
      f('date', 'Date', 'date', { ...req, help: 'Year, or year-month, or full date: 2025, 2025-10, 2025-10-21.' }),
      f('dateLabel', 'Date as you want it shown', 'text', { help: 'Optional, for example Fall 2025.' }),
      f('organiser', 'Organiser'),
      f('type', 'Type', 'select', { options: ['contest', 'olympiad', 'recitation', 'academic', 'creator', 'other'] }),
      f('description', 'What happened', 'longtext'),
      f('certificate', 'Certificate picture', 'image'),
      f('photos', 'Prize and event photos', 'photos'),
      f('link', 'Link to the result', 'url'),
      f('featured', 'Feature on home page', 'bool'),
    ],
  },
  {
    key: 'projects', label: 'Projects', one: 'project', title: 'title',
    fields: [
      f('title', 'Project name', 'text', req),
      f('summary', 'One sentence about it'),
      f('tools', 'Tools used', 'tags', { help: 'Separate with commas.' }),
      f('year', 'Year'),
      f('role', 'My part'),
      f('team', 'Made together with', 'tags', { help: 'Names of the others in the team, separated with commas. Leave it empty if you made it alone.' }),
      f('type', 'Kind of project', 'text', { help: 'For example Robotics. Used for the filter on the Work page.' }),
      f('drawing', 'Drawing', 'select', { options: ['pattern', 'plotter', 'lock', 'head', 'tree', 'battery'], help: 'Shown on the front page, and everywhere else until there is a photo.' }),
      f('game', 'Small game', 'select', { options: ['plotter', 'locker', 'forest'], help: 'A game about the project, on the front page and on the page of the project. Leave it empty for none.' }),
      f('photos', 'Photos', 'photos'),
      f('problem', 'The problem', 'longtext'),
      f('built', 'What you built', 'longtext'),
      f('wentWrong', 'What went wrong', 'longtext'),
      f('result', 'The result', 'longtext'),
      f('next', 'What comes next', 'longtext', { help: 'What you plan to add or improve.' }),
      f('compare', 'Before and after pictures', 'compare'),
      f('video', 'Video (YouTube link)', 'url'),
      f('code', 'Code link', 'url'),
      f('demo', 'Demo link', 'url'),
      f('docs', 'Document link', 'url'),
      f('featured', 'Feature on home page', 'bool'),
    ],
  },
  {
    key: 'journey', label: 'Journey', one: 'journey step', title: 'title',
    fields: [
      f('period', 'When', 'text', req),
      f('title', 'Heading', 'text', req),
      f('text', 'What happened', 'longtext', req),
      f('drawing', 'Small drawing', 'select', { options: ['pen', 'loop', 'board', 'graph', 'mic', 'flag'] }),
      f('links', 'What came out of this step', 'refs', { from: ['projects', 'achievements', 'participation'], help: 'These open when a visitor presses the step.' }),
      f('showSolved', 'Show how many problems I have solved', 'bool', { help: 'Adds up the numbers in Coding profiles, so it is never out of date.' }),
    ],
  },
  {
    key: 'focus', label: 'What I do', one: 'focus area', title: 'title',
    fields: [f('title', 'Heading', 'text', req), f('text', 'Two or three sentences', 'longtext', req)],
  },
  {
    key: 'talks', label: 'Talks', one: 'talk', title: 'title',
    fields: [
      f('title', 'Talk title', 'text', req),
      f('event', 'Event'),
      f('date', 'Date', 'date', req),
      f('summary', 'Summary', 'longtext'),
      f('photos', 'Photos', 'photos'),
      f('slides', 'Slides link', 'url'),
      f('video', 'Video link', 'url'),
    ],
  },
  {
    key: 'research', label: 'Research', one: 'research item', title: 'title',
    fields: [
      f('title', 'Title', 'text', req),
      f('status', 'Status', 'text', { help: 'For example In progress, Published.' }),
      f('summary', 'Summary', 'longtext', req),
      f('problem', 'Problem', 'longtext'),
      f('method', 'Method', 'longtext'),
      f('hardware', 'Hardware', 'longtext'),
      f('software', 'Software', 'longtext'),
      f('future', 'Future work', 'longtext'),
      f('link', 'Link', 'url'),
    ],
  },
  {
    key: 'videos', label: 'Videos', one: 'video', title: 'title',
    fields: [
      f('title', 'Video title', 'text', req),
      f('url', 'YouTube link', 'url', req),
      f('date', 'Date', 'date'),
      f('summary', 'What you did in it', 'longtext'),
      f('compare', 'Raw frame and graded frame', 'compare'),
    ],
  },
  {
    key: 'skills', label: 'Skills', one: 'skill group', title: 'title',
    fields: [
      f('title', 'Group name', 'text', req),
      f('items', 'Skills', 'tags', { ...req, help: 'Separate with commas.' }),
      f('note', 'Proof', 'text', { help: 'Optional, for example: used in my pen plotter firmware.' }),
    ],
  },
  {
    key: 'education', label: 'Education', one: 'education entry', title: 'title',
    fields: [
      f('title', 'Degree or certificate', 'text', req),
      f('place', 'School or university', 'text', req),
      f('period', 'Years'),
      f('detail', 'Grade or detail'),
    ],
  },
  {
    key: 'experience', label: 'Experience', one: 'experience entry', title: 'title',
    fields: [
      f('title', 'Role', 'text', req),
      f('place', 'Where'),
      f('period', 'When'),
      f('detail', 'What you did', 'longtext'),
    ],
  },
  {
    key: 'participation', label: 'Participation', one: 'participation entry', title: 'title',
    fields: [
      f('title', 'Event or competition', 'text', req),
      f('short', 'Short name', 'text', { help: 'A few words for the ticket on the home page, for example World Invention Competition.' }),
      f('organiser', 'Organiser'),
      f('date', 'Date', 'date'),
      f('detail', 'Detail'),
      f('certificate', 'Certificate picture', 'image'),
      f('link', 'Link', 'url'),
    ],
  },
  {
    key: 'languages', label: 'Languages', one: 'language', title: 'name',
    fields: [
      f('name', 'Language', 'text', req),
      f('level', 'Level', 'select', { options: ['native', 'fluent', 'professional', 'conversational', 'basic'] }),
    ],
  },
  {
    key: 'profiles', label: 'Coding profiles', one: 'coding profile', title: 'name',
    fields: [
      f('name', 'Site name', 'text', req),
      f('network', 'Site', 'select', { options: ['codeforces', 'vjudge', 'beecrowd', 'github', 'other'] }),
      f('handle', 'Handle', 'text', req),
      f('url', 'Profile link', 'url', req),
      f('solved', 'Problems solved', 'number', { help: 'Codeforces updates itself.' }),
      f('rating', 'Rating', 'number'),
      f('checked', 'Date you checked these numbers', 'date'),
    ],
  },
  {
    key: 'links', label: 'Social links', one: 'link', title: 'label',
    fields: [f('label', 'Name', 'text', req), f('url', 'Link', 'url', req)],
  },
  {
    key: 'more', label: 'More sections', one: 'section', title: 'heading',
    fields: [
      f('heading', 'Section heading', 'text', { ...req, help: 'For example Volunteering.' }),
      f('entries', 'Entries', 'entries'),
    ],
  },
];

export const ENTRY_FIELDS = [
  f('title', 'Title', 'text', req),
  f('detail', 'Detail', 'longtext'),
  f('date', 'Date', 'date'),
  f('link', 'Link', 'url'),
];

export const IMAGE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(jpe?g|png|webp|gif|avif)$/i;
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const REF = /^[a-z]+\/[a-z0-9]+(-[a-z0-9]+)*$/;

export function slug(text) {
  return String(text || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/g, '');
}

export function isDate(v) {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(v);
  if (!m) return false;
  const [, y, mo, d] = m;
  if (mo && (+mo < 1 || +mo > 12)) return false;
  if (d && (+d < 1 || +d > new Date(Date.UTC(+y, +mo, 0)).getUTCDate())) return false;
  return +y >= 1990 && +y <= 2100;
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const empty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '')
  || (Array.isArray(v) && v.length === 0);

// Returns a problem in plain words, or '' when the value is fine.
function valueProblem(field, v) {
  switch (field.type) {
    case 'text': case 'longtext': return typeof v === 'string' ? '' : 'must be text';
    case 'email': return typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'is not an email address';
    case 'url': return typeof v === 'string' && /^(https?:\/\/[^\s]+\.[^\s]+|mailto:[^\s]+@[^\s]+)$/i.test(v) ? '' : 'is not a full link (it should start with https://)';
    case 'date': return typeof v === 'string' && isDate(v) ? '' : 'is not a date like 2025, 2025-10 or 2025-10-21';
    case 'number': return Number.isFinite(v) && v >= 0 ? '' : 'must be a number';
    case 'bool': return typeof v === 'boolean' ? '' : 'must be yes or no';
    case 'select': return field.options.includes(v) ? '' : `must be one of: ${field.options.join(', ')}`;
    case 'tags': return Array.isArray(v) && v.every((t) => typeof t === 'string') ? '' : 'must be a list of words';
    case 'refs': return Array.isArray(v) && v.every((r) => typeof r === 'string' && REF.test(r)) ? '' : 'must be a list of entries such as projects/pen-plotter';
    case 'image': return typeof v === 'string' && IMAGE_NAME.test(v) ? '' : 'must be a picture file name such as photo.jpg (no spaces or folders)';
    case 'photos':
      return Array.isArray(v) && v.every((p) => isObj(p) && IMAGE_NAME.test(p.file || '')
        && Object.keys(p).every((k) => k === 'file' || k === 'caption')) ? '' : 'has a photo without a valid file name';
    case 'compare': {
      if (!isObj(v) || !Object.keys(v).every((k) => k === 'before' || k === 'after')) return 'must have a before and an after picture';
      if (!v.before && !v.after) return '';
      return IMAGE_NAME.test(v.before || '') && IMAGE_NAME.test(v.after || '') ? '' : 'needs both a before and an after picture';
    }
    case 'entries': return Array.isArray(v) && v.every(isObj) ? '' : 'must be a list of entries';
    default: return 'has an unknown type';
  }
}

function checkFields(fields, obj, where, add, extraKeys) {
  const known = new Set([...fields.map((x) => x.key), ...extraKeys]);
  for (const k of Object.keys(obj)) {
    if (!known.has(k)) add(k, `${where} has an unknown field "${k}". Check the spelling.`);
  }
  for (const field of fields) {
    const v = obj[field.key];
    if (empty(v)) {
      if (field.required) add(field.key, `${where} has no ${field.label.toLowerCase()}.`);
      continue;
    }
    const problem = valueProblem(field, v);
    if (problem) add(field.key, `${where}: "${field.label}" ${problem}.`);
  }
}

// Returns a list of problems: [{ section, index, field, message }]. An empty list means the file is good.
export function validate(data) {
  const errors = [];
  const push = (section, index, field, message) => errors.push({ section, index, field, message });
  if (!isObj(data)) return [{ section: '', index: -1, field: '', message: 'The file is not a portfolio file.' }];
  if (data.version !== VERSION) push('', -1, 'version', `This file is version ${data.version ?? 'unknown'}; the site needs version ${VERSION}.`);
  if (!isDate(String(data.updated || ''))) push('', -1, 'updated', 'The "updated" date is missing.');
  const top = new Set(['version', 'updated', ...OBJECTS.map((s) => s.key), ...LISTS.map((s) => s.key)]);
  for (const k of Object.keys(data)) if (!top.has(k)) push('', -1, k, `Unknown section "${k}". Check the spelling.`);

  for (const section of OBJECTS) {
    const obj = data[section.key];
    if (!isObj(obj)) { push(section.key, -1, '', `The "${section.label}" part is missing.`); continue; }
    checkFields(section.fields, obj, section.label, (field, msg) => push(section.key, -1, field, msg), []);
  }

  for (const section of LISTS) {
    const list = data[section.key];
    if (list === undefined) continue;
    if (!Array.isArray(list)) { push(section.key, -1, '', `"${section.label}" must be a list.`); continue; }
    const seen = new Set();
    list.forEach((item, index) => {
      const One = section.one[0].toUpperCase() + section.one.slice(1);
      const where = `${One} ${index + 1}`;
      const add = (field, msg) => push(section.key, index, field, msg);
      if (!isObj(item)) { add('', `${where} is not valid.`); return; }
      if (typeof item.id !== 'string' || !ID.test(item.id)) add('id', `${where} has a missing or invalid id.`);
      else if (seen.has(item.id)) add('id', `${where} has the same id as an earlier one ("${item.id}").`);
      seen.add(item.id);
      if (item.hidden !== undefined && typeof item.hidden !== 'boolean') add('hidden', `${where}: "hidden" must be yes or no.`);
      checkFields(section.fields, item, where, add, ['id', 'hidden']);
      if (section.key === 'more' && Array.isArray(item.entries)) {
        item.entries.forEach((entry, i) => {
          if (isObj(entry)) checkFields(ENTRY_FIELDS, entry, `${where}, entry ${i + 1}`, add, []);
        });
      }
    });
  }
  return errors;
}

// Every picture file name the data refers to.
export function imagesUsed(data) {
  const out = [];
  const add = (name, where) => { if (name) out.push({ name, where }); };
  add(data.person?.photo, 'About me');
  add(data.person?.videoCover, 'About me');
  add(data.site?.logo, 'Site settings');
  for (const section of LISTS) {
    for (const [i, item] of (data[section.key] || []).entries()) {
      const where = `${section.one} ${i + 1}`;
      for (const field of section.fields) {
        const v = item[field.key];
        if (!v) continue;
        if (field.type === 'image') add(v, where);
        if (field.type === 'photos') v.forEach((p) => add(p.file, where));
        if (field.type === 'compare') { add(v.before, where); add(v.after, where); }
      }
    }
  }
  return out;
}

export function emptyData(today) {
  const data = { version: VERSION, updated: today, person: {}, site: {} };
  for (const s of LISTS) data[s.key] = [];
  return data;
}
