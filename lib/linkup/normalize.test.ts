import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emailOf, rowsOf, toCompany, toPerson } from './normalize.ts';

test('rowsOf finds result lists under different keys', () => {
  assert.deepEqual(rowsOf({ results: [1] }), [1]);
  assert.deepEqual(rowsOf({ employees: [2] }), [2]);
  assert.deepEqual(rowsOf([3]), [3]);
  assert.deepEqual(rowsOf(null), []);
});

test('toPerson splits name and builds a profile URL', () => {
  const p = toPerson({ name: 'Anna Maria Svensson', headline: 'CEO at Acme', public_identifier: 'annas' });
  assert.equal(p.first_name, 'Anna');
  assert.equal(p.last_name, 'Maria Svensson');
  assert.equal(p.title, 'CEO at Acme');
  assert.equal(p.linkedin_url, 'https://www.linkedin.com/in/annas/');
});

test('toCompany reads headquarters and employee counts', () => {
  const c = toCompany({ company_name: 'Acme', staff_count: '1,200', headquarters: { city: 'Stockholm', country: 'SE' }, website: 'https://acme.se' });
  assert.equal(c.name, 'Acme');
  assert.equal(c.employees, 1200);
  assert.equal(c.city, 'Stockholm');
  assert.equal(c.website, 'https://acme.se');
});

test('emailOf reads email and status variants', () => {
  assert.deepEqual(emailOf({ email: 'a@b.se', status: 'valid' }), { email: 'a@b.se', status: 'valid' });
  assert.deepEqual(emailOf({ emails: [{ email: 'c@d.se' }], is_valid: false }), { email: 'c@d.se', status: 'invalid' });
});
