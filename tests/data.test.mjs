// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validate, imagesUsed, emptyData, slug, isDate } from '../src/schema/rules.mjs';

const real = () => JSON.parse(fs.readFileSync(new URL('../content/portfolio.json', import.meta.url), 'utf8'));
const messages = (data) => validate(data).map((e) => e.message).join('\n');

test('the site file is valid and its pictures exist', () => {
  assert.deepEqual(validate(real()), []);
  for (const image of imagesUsed(real())) {
    assert.ok(fs.existsSync(new URL(`../content/images/${image.name}`, import.meta.url)), image.name);
  }
});

test('a misspelled field is named', () => {
  const data = real();
  data.achievements[0].titel = 'x';
  assert.match(messages(data), /unknown field "titel"/);
});

test('a misspelled section is named', () => {
  const data = real();
  data.achivements = [];
  assert.match(messages(data), /Unknown section "achivements"/);
});

test('two entries cannot share an id', () => {
  const data = real();
  data.projects[1].id = data.projects[0].id;
  assert.match(messages(data), /same id/);
});

test('required boxes and dates are checked', () => {
  const data = real();
  delete data.achievements[0].result;
  data.achievements[1].date = '2025-13';
  const text = messages(data);
  assert.match(text, /Achievement 1 has no result/);
  assert.match(text, /Achievement 2: "Date" is not a date/);
});

test('links must be web addresses, so a file cannot carry a script link', () => {
  const data = real();
  data.links[0].url = 'javascript:alert(1)';
  assert.match(messages(data), /not a full link/);
});

test('picture names cannot point outside the images folder', () => {
  const data = real();
  data.person.photo = '../secret.jpg';
  assert.match(messages(data), /must be a picture file name/);
});

test('journey steps link to entries that exist', () => {
  const data = real();
  for (const step of data.journey) {
    for (const ref of step.links ?? []) {
      const [section, id] = ref.split('/');
      assert.ok(data[section]?.some((x) => x.id === id), ref);
    }
  }
  data.journey[0].links = ['../secret'];
  assert.match(messages(data), /must be a list of entries/);
});

test('an empty file of the right shape is valid apart from the required boxes', () => {
  const data = emptyData('2026-01-01');
  data.person = { name: 'A', tagline: 'B', email: 'a@b.co' };
  data.site = { url: 'https://example.com' };
  assert.deepEqual(validate(data), []);
});

test('ids and dates', () => {
  assert.equal(slug('  C++ Contest: Résumé 2025! '), 'c-contest-resume-2025');
  assert.equal(slug('বাংলা'), '');
  assert.ok(isDate('2024-02-29'));
  assert.ok(!isDate('2025-02-29'));
  assert.ok(!isDate('25-02-01'));
});
