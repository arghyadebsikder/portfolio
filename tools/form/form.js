// The data form. VERSION, OBJECTS, LISTS, ENTRY_FIELDS, validate, imagesUsed, slug come from the site's rules.
(() => {
  const DRAFT = 'portfolio-form-draft';
  const $ = (s) => document.querySelector(s);
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  const ORDER = ['person', 'journey', 'focus', 'achievements', 'projects', 'talks', 'research', 'videos', 'skills', 'education', 'experience', 'participation', 'languages', 'profiles', 'links', 'more', 'site'];
  const SECTIONS = ORDER.map((key) => OBJECTS.find((s) => s.key === key) || LISTS.find((s) => s.key === key));
  const isList = (s) => LISTS.includes(s);

  let data = fill(clone(BUILT_IN));
  let current = 'person';
  let openEntry = null;           // the entry object being edited
  let dirty = false;
  let draftTime = null;
  const pictures = new Map();     // file name -> Blob, pictures added in this form

  function fill(d) {
    for (const s of OBJECTS) d[s.key] ||= {};
    for (const s of LISTS) d[s.key] ||= [];
    d.version = VERSION;
    return d;
  }

  // Small helper to build elements without ever putting typed text into HTML.
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (k === 'class') node.className = v;
      else if (k in node && k !== 'list') node[k] = v;
      else node.setAttribute(k, v);
    }
    node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return node;
  }

  /* ---------- remembering unfinished work ---------- */

  let db = null;
  const idb = new Promise((resolve) => {
    try {
      const req = indexedDB.open('portfolio-form', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('pictures');
      req.onsuccess = () => resolve((db = req.result));
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
  const store = (mode) => db.transaction('pictures', mode).objectStore('pictures');
  const rememberPicture = (name, blob) => idb.then(() => db && store('readwrite').put(blob, name));
  const forgetPictures = () => idb.then(() => db && store('readwrite').clear());
  const recallPictures = () => idb.then(() => new Promise((resolve) => {
    if (!db) return resolve();
    const req = store('readonly').openCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (!c) return resolve();
      pictures.set(c.key, c.value);
      c.continue();
    };
    req.onerror = () => resolve();
  }));

  function save() {
    dirty = true;
    try { localStorage.setItem(DRAFT, JSON.stringify({ at: new Date().toISOString(), data })); } catch {}
  }
  function clearDraft() {
    try { localStorage.removeItem(DRAFT); } catch {}
    forgetPictures();
  }

  /* ---------- pictures ---------- */

  const previews = new Map();
  const preview = (name) => {
    if (!pictures.has(name)) return null;
    if (!previews.has(name)) previews.set(name, URL.createObjectURL(pictures.get(name)));
    return previews.get(name);
  };

  // Shrinks a picture to at most 1600 px, saves it as a small WebP (JPG where the browser cannot) and gives it a clean name.
  async function addPicture(file) {
    let bitmap;
    try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch { alert(`"${file.name}" could not be read as a picture. Use a JPG, PNG or WEBP file.`); return null; }
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = el('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
    const g = canvas.getContext('2d');
    g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const toBlob = (type, quality) => new Promise((r) => canvas.toBlob(r, type, quality));
    let blob = await toBlob('image/webp', 0.82);
    // Safari cannot write WebP from a canvas and hands back a PNG instead. That is kept only for a picture
    // with a see-through background; any other picture becomes a JPG, which is much smaller.
    if (!blob || blob.type !== 'image/webp') {
      const alpha = g.getImageData(0, 0, canvas.width, canvas.height).data;
      let clear = false;
      for (let i = 3; i < alpha.length && !clear; i += 40) clear = alpha[i] < 250;
      if (!clear) blob = await toBlob('image/jpeg', 0.84);
    }
    const ext = { 'image/webp': 'webp', 'image/png': 'png' }[blob.type] || 'jpg';
    const base = slug(file.name.replace(/\.[^.]+$/, '')) || 'picture';
    const used = new Set([...pictures.keys(), ...imagesUsed(data).map((i) => i.name)]);
    let name = `${base}.${ext}`;
    for (let i = 2; used.has(name); i++) name = `${base}-${i}.${ext}`;
    pictures.set(name, blob);
    rememberPicture(name, blob);
    return name;
  }

  function picker(label, multiple, onPick) {
    const input = el('input', {
      type: 'file', accept: 'image/*', multiple, hidden: true,
      onchange: async () => {
        for (const file of input.files) {
          const name = await addPicture(file);
          if (name) onPick(name);
        }
        save(); render();
      },
    });
    return el('label', { class: 'file-button' }, label, input);
  }

  const thumb = (name) => preview(name)
    ? el('img', { src: preview(name), alt: '' })
    : el('span', { class: 'hint' }, 'On your site:');

  /* ---------- one field ---------- */

  function fieldRow(field, obj, key) {
    const id = `f-${key}-${field.key}`;
    const row = el('div', { class: 'field', 'data-field': field.key });
    const set = (v) => {
      if (v === '' || v === undefined || (Array.isArray(v) && !v.length)) delete obj[field.key];
      else obj[field.key] = v;
      row.classList.remove('bad');
      save();
    };
    const title = () => [field.label, field.required ? el('span', { class: 'req' }, ' (needed)') : null];
    const value = obj[field.key];

    if (field.type === 'bool') {
      row.classList.add('check');
      row.append(el('label', {}, el('input', { type: 'checkbox', checked: !!value, onchange: (e) => set(e.target.checked || '') }), field.label));
      return row;
    }

    const labelled = ['image', 'photos', 'compare', 'entries', 'refs'].includes(field.type)
      ? el('span', { class: 'label' }, title())
      : el('label', { htmlFor: id }, title());
    row.append(labelled);

    if (field.type === 'longtext') {
      row.append(el('textarea', { id, value: value || '', oninput: (e) => set(e.target.value) }));
    } else if (field.type === 'select') {
      row.append(el('select', { id, onchange: (e) => set(e.target.value) },
        el('option', { value: '' }, 'Choose'),
        field.options.map((o) => el('option', { value: o, selected: o === value }, o[0].toUpperCase() + o.slice(1)))));
    } else if (field.type === 'tags') {
      row.append(el('input', { id, type: 'text', value: (value || []).join(', '), oninput: (e) => set(e.target.value.split(',').map((t) => t.trim()).filter(Boolean)) }));
    } else if (field.type === 'number') {
      row.append(el('input', { id, type: 'text', inputMode: 'numeric', value: value ?? '', oninput: (e) => { const t = e.target.value.trim(); set(t === '' ? '' : Number.isFinite(+t) ? +t : t); } }));
    } else if (field.type === 'refs') {
      // Tick boxes for entries of other sections. They are stored as "section/id".
      const box = el('div', { class: 'refs' });
      for (const key of field.from) {
        const section = LISTS.find((s) => s.key === key);
        for (const item of data[key]) {
          if (!item[section.title]) continue;
          item.id ||= uniqueId(section, item);
          const ref = `${key}/${item.id}`;
          box.append(el('label', {},
            el('input', {
              type: 'checkbox', checked: (value || []).includes(ref),
              onchange: (e) => set([...(obj[field.key] || []).filter((r) => r !== ref), ...(e.target.checked ? [ref] : [])]),
            }), nameOf(section, item)));
        }
      }
      row.append(box);
    } else if (field.type === 'image') {
      const box = el('div', { class: 'pictures' });
      if (value) box.append(el('div', { class: 'picture' }, thumb(value), el('span', {}, value), el('button', { type: 'button', onclick: () => { set(''); render(); } }, 'Remove')));
      box.append(el('div', {}, picker(value ? 'Choose another picture' : 'Choose a picture', false, (name) => set(name))));
      row.append(box);
    } else if (field.type === 'photos') {
      const box = el('div', { class: 'pictures' });
      (value || []).forEach((photo, i) => box.append(el('div', { class: 'picture' },
        thumb(photo.file), el('span', {}, photo.file),
        el('input', { type: 'text', placeholder: 'Caption: what the picture shows', 'aria-label': `Caption for ${photo.file}`, value: photo.caption || '', oninput: (e) => { if (e.target.value) photo.caption = e.target.value; else delete photo.caption; save(); } }),
        el('button', { type: 'button', disabled: i === 0, onclick: () => { [value[i - 1], value[i]] = [value[i], value[i - 1]]; save(); render(); } }, 'Up'),
        el('button', { type: 'button', onclick: () => { set(value.filter((_, j) => j !== i)); render(); } }, 'Remove'))));
      box.append(el('div', {}, picker('Add pictures', true, (name) => { obj[field.key] = [...(obj[field.key] || []), { file: name }]; })));
      row.append(box);
    } else if (field.type === 'compare') {
      const box = el('div', { class: 'pictures' });
      for (const side of ['before', 'after']) {
        const name = value?.[side];
        const put = (v) => {
          const next = { ...(obj[field.key] || {}) };
          if (v) next[side] = v; else delete next[side];
          set(Object.keys(next).length ? next : '');
        };
        box.append(el('div', { class: 'picture' }, el('strong', {}, side === 'before' ? 'Before' : 'After'), name ? thumb(name) : null, name ? el('span', {}, name) : null,
          picker(name ? 'Change' : 'Choose a picture', false, put), name ? el('button', { type: 'button', onclick: () => { put(''); render(); } }, 'Remove') : null));
      }
      row.append(box);
    } else if (field.type === 'entries') {
      const box = el('div', { class: 'sub' });
      (value || []).forEach((entry, i) => box.append(el('div', { class: 'card' },
        el('div', { class: 'fields', style: 'margin:0' }, ENTRY_FIELDS.map((f) => fieldRow(f, entry, `${key}-${i}`)),
          el('div', {}, el('button', { type: 'button', class: 'danger', onclick: () => { if (confirm('Delete this entry?')) { set(value.filter((_, j) => j !== i)); render(); } } }, 'Delete entry'))))));
      box.append(el('div', {}, el('button', { type: 'button', onclick: () => { obj[field.key] = [...(obj[field.key] || []), {}]; save(); render(); } }, 'Add an entry')));
      row.append(box);
    } else {
      // text, email, url, date
      const placeholder = field.type === 'date' ? '2026-03-15, 2026-03 or 2026' : field.type === 'url' ? 'https://' : '';
      row.append(el('input', { id, type: field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text', placeholder, value: value ?? '', oninput: (e) => set(e.target.value.trim() === '' ? '' : e.target.value) }));
    }
    if (field.help) row.append(el('p', { class: 'hint' }, field.help));
    return row;
  }

  /* ---------- sections ---------- */

  const nameOf = (section, item) => item[section.title] || `New ${section.one}`;

  function uniqueId(section, item) {
    const base = slug(item[section.title]) || section.key.replace(/s$/, '');
    const used = new Set(data[section.key].filter((x) => x !== item).map((x) => x.id));
    let id = base;
    for (let i = 2; used.has(id); i++) id = `${base}-${i}`;
    return id;
  }

  let removed = null, undoTimer = 0;
  function remove(section, index) {
    const item = data[section.key][index];
    if (!confirm(`Delete "${nameOf(section, item)}"?`)) return;
    data[section.key].splice(index, 1);
    removed = { section, index, item };
    save(); render();
    const bar = $('#undo');
    bar.querySelector('span').textContent = `Deleted "${nameOf(section, item)}".`;
    bar.hidden = false;
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => (bar.hidden = true), 12000);
  }
  $('#undo button').addEventListener('click', () => {
    if (!removed) return;
    data[removed.section.key].splice(removed.index, 0, removed.item);
    current = removed.section.key;
    removed = null;
    $('#undo').hidden = true;
    save(); render();
  });

  function listView(section) {
    const list = data[section.key];
    const swap = (i, j) => { [list[i], list[j]] = [list[j], list[i]]; save(); render(); };
    return [
      el('div', { class: 'card' },
        el('h2', {}, section.label),
        el('p', { class: 'hint' }, list.length ? 'Entries with a date are shown newest first. Everything else keeps the order you give it here.' : 'Nothing here yet. A section with no entries does not appear on the site.'),
        el('button', {
          type: 'button', class: 'primary', onclick: () => {
            const item = {};
            list.unshift(item);
            openEntry = item;
            save(); render();
            $('#view input, #view textarea')?.focus();
          },
        }, `Add ${section.one}`)),
      list.map((item, i) => {
        const isOpen = item === openEntry;
        return el('div', { class: `card entry${item.hidden ? ' hidden-entry' : ''}`, 'data-index': i },
          el('div', { class: 'entry-head' },
            el('span', { class: 'name' }, nameOf(section, item), item.hidden ? el('span', { class: 'tag' }, 'Hidden') : null, item.featured ? el('span', { class: 'tag' }, 'On home page') : null),
            el('button', { type: 'button', 'aria-expanded': String(isOpen), onclick: () => { openEntry = isOpen ? null : item; render(); } }, isOpen ? 'Close' : 'Edit'),
            el('button', { type: 'button', disabled: i === 0, onclick: () => swap(i, i - 1) }, 'Up'),
            el('button', { type: 'button', disabled: i === list.length - 1, onclick: () => swap(i, i + 1) }, 'Down'),
            el('button', { type: 'button', onclick: () => { if (item.hidden) delete item.hidden; else item.hidden = true; save(); render(); } }, item.hidden ? 'Show' : 'Hide for now'),
            el('button', { type: 'button', class: 'danger', onclick: () => remove(section, i) }, 'Delete')),
          isOpen ? el('div', { class: 'fields' }, section.fields.map((f) => fieldRow(f, item, `${section.key}-${i}`))) : null);
      }),
    ];
  }

  function missing() {
    const out = [];
    const list = (items) => items.map((x) => x.title).join(', ');
    const shown = (key) => data[key].filter((x) => !x.hidden);
    const p = shown('projects');
    const noPhoto = p.filter((x) => !x.photos?.length);
    const noText = p.filter((x) => !x.summary || !(x.built || x.problem));
    const noProof = shown('achievements').filter((x) => !x.certificate);
    if (noPhoto.length) out.push(`Photos for: ${list(noPhoto)}.`);
    if (noText.length) out.push(`Description for: ${list(noText)}.`);
    if (noProof.length) out.push(`Certificate pictures for: ${list(noProof)}.`);
    const noNumber = shown('profiles').filter((x) => ['vjudge', 'beecrowd'].includes(x.network) && x.solved === undefined);
    if (noNumber.length) out.push(`Solved count for: ${noNumber.map((x) => x.name).join(', ')}.`);
    if (!data.site.formEndpoint) out.push('A contact form service address (Site settings). Until then the form opens the visitor’s email app.');
    return out;
  }

  function render() {
    const nav = $('#nav');
    nav.replaceChildren(...SECTIONS.map((s) => el('button', {
      type: 'button', 'aria-current': String(s.key === current), 'data-section': s.key,
      onclick: () => { current = s.key; openEntry = null; render(); window.scrollTo(0, 0); },
    }, el('span', {}, s.label), isList(s) && data[s.key].length ? el('span', { class: 'count' }, String(data[s.key].length)) : null)));

    const section = SECTIONS.find((s) => s.key === current);
    const view = $('#view');
    const gaps = missing();
    view.replaceChildren(...[
      isList(section) ? listView(section) : el('div', { class: 'card' }, el('h2', {}, section.label), el('div', { class: 'fields' }, section.fields.map((f) => fieldRow(f, data[section.key], section.key)))),
      current === 'person' && gaps.length ? el('div', { class: 'card' }, el('strong', {}, 'Still missing on your site'), el('ul', {}, gaps.map((g) => el('li', {}, g)))) : null,
    ].flat(Infinity).filter(Boolean));
  }

  function message(kind, ...children) {
    $('#messages').replaceChildren(el('div', { class: kind }, ...children));
  }

  /* ---------- check and download ---------- */

  function prepared() {
    const out = clone(data);
    out.updated = today();
    for (const s of LISTS) {
      out[s.key].forEach((item, i) => {
        if (!item.id) item.id = data[s.key][i].id = uniqueId(s, data[s.key][i]);
      });
      // A tick for an entry that has been deleted since is dropped.
      for (const field of s.fields.filter((f) => f.type === 'refs')) {
        out[s.key].forEach((item) => {
          if (!item[field.key]) return;
          item[field.key] = item[field.key].filter((r) => { const [key, id] = r.split('/'); return out[key]?.some((x) => x.id === id); });
          if (!item[field.key].length) delete item[field.key];
        });
      }
      if (s.key === 'more') out.more.forEach((m) => { if (m.entries) m.entries = m.entries.filter((e) => Object.keys(e).length); });
    }
    // Sections and ids first, so the file stays readable.
    const ordered = { version: VERSION, updated: out.updated, person: out.person, site: out.site };
    for (const s of LISTS) ordered[s.key] = out[s.key].map(({ id, ...rest }) => ({ id, ...rest }));
    return ordered;
  }

  function jump(problem) {
    const section = SECTIONS.find((s) => s.key === problem.section);
    if (!section) return;
    current = section.key;
    openEntry = isList(section) ? data[section.key][problem.index] : null;
    render();
    const scope = isList(section) ? document.querySelector(`.entry[data-index="${problem.index}"]`) : $('#view');
    const row = scope?.querySelector(`[data-field="${problem.field}"]`) || scope;
    if (!row) return;
    row.classList.add('bad');
    row.scrollIntoView({ block: 'center' });
    row.querySelector('input, textarea, select, button')?.focus({ preventScroll: true });
  }

  function download(name, blob) {
    const a = el('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  // A minimal ZIP writer (stored, not compressed: the pictures are already compressed).
  const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const parts = [], central = [];
    let offset = 0;
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const header = (size, values) => {
      const view = new DataView(new ArrayBuffer(size));
      let at = 0;
      for (const [bytes, v] of values) { bytes === 4 ? view.setUint32(at, v, true) : view.setUint16(at, v, true); at += bytes; }
      return new Uint8Array(view.buffer);
    };
    for (const [path, bytes] of files) {
      const name = new TextEncoder().encode(path);
      const crc = crc32(bytes);
      parts.push(header(30, [[4, 0x04034b50], [2, 20], [2, 0x0800], [2, 0], [2, time], [2, date], [4, crc], [4, bytes.length], [4, bytes.length], [2, name.length], [2, 0]]), name, bytes);
      central.push(header(46, [[4, 0x02014b50], [2, 20], [2, 20], [2, 0x0800], [2, 0], [2, time], [2, date], [4, crc], [4, bytes.length], [4, bytes.length], [2, name.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), name);
      offset += 30 + name.length + bytes.length;
    }
    const size = central.reduce((a, p) => a + p.length, 0);
    const end = header(22, [[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, offset], [2, 0]]);
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  }

  $('#download').addEventListener('click', async () => {
    const out = prepared();
    const errors = validate(out);
    if (errors.length) {
      message('problems', el('strong', {}, `Fix ${errors.length === 1 ? 'this' : `these ${errors.length} things`} before downloading:`),
        el('ul', {}, errors.map((e) => el('li', {}, el('button', { type: 'button', onclick: () => jump(e) }, e.message)))));
      window.scrollTo(0, 0);
      return;
    }
    const json = JSON.stringify(out, null, 2) + '\n';
    const added = [...new Set(imagesUsed(out).map((i) => i.name))].filter((n) => pictures.has(n));
    if (!added.length) {
      download('portfolio.json', new Blob([json], { type: 'application/json' }));
      message('done', el('strong', {}, 'portfolio.json is in your Downloads folder. '), 'On GitHub, open the content folder, choose "Add file", then "Upload files", and drop it there. The site rebuilds by itself.');
    } else {
      const files = [['content/portfolio.json', new TextEncoder().encode(json)]];
      for (const name of added) files.push([`content/images/${name}`, new Uint8Array(await pictures.get(name).arrayBuffer())]);
      download('portfolio-update.zip', zip(files));
      message('done', el('strong', {}, `portfolio-update.zip is in your Downloads folder, with ${added.length} new ${added.length === 1 ? 'picture' : 'pictures'}. `),
        'Unzip it. On GitHub, open your repository, choose "Add file", then "Upload files", and drag the whole content folder in. The site rebuilds by itself.');
    }
    dirty = false;
    window.scrollTo(0, 0);
  });

  $('#open').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (dirty && !confirm('Replace what is in the form with this file? Changes you have not downloaded will be lost.')) return;
    try {
      const opened = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
      if (!opened || typeof opened !== 'object' || !opened.person) throw new Error('not a portfolio file');
      if (opened.version !== VERSION) {
        message('problems', el('strong', {}, `That file is in the old format, so it was not opened. Choose content/portfolio.json.`));
        return;
      }
      data = fill(opened);
      pictures.clear();
      clearDraft();
      dirty = false;
      current = 'person';
      openEntry = null;
      render();
      message('done', `Opened ${file.name}.`);
    } catch {
      message('problems', el('strong', {}, `${file.name} could not be read. Choose content/portfolio.json.`));
    }
  });

  addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

  // Unfinished work from last time.
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT) || 'null');
    if (draft?.data?.version === VERSION) { data = fill(draft.data); draftTime = new Date(draft.at); }
  } catch {}
  render();
  if (draftTime) {
    recallPictures().then(render);
    message('notice', `Showing your unfinished work from ${draftTime.toLocaleString()}. The downloaded file is still the only real copy. `,
      el('button', {
        type: 'button', onclick: () => {
          if (!confirm('Throw away the unfinished work and start from the built-in copy?')) return;
          clearDraft(); data = fill(clone(BUILT_IN)); pictures.clear(); dirty = false; openEntry = null;
          $('#messages').replaceChildren(); render();
        },
      }, 'Discard it'));
  }
})();
