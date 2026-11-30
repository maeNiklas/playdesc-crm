import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapHeaders, parseCsv } from './csv.ts';
import { IMPORT_FIELDS, rowsToRecords } from './import.ts';

test('rowsToRecords maps a large CSV to known fields', () => {
  const lines = ['Förnamn;Efternamn;E-post;Företag'];
  for (let i = 0; i < 12000; i++) lines.push(`Anna${i};Svensson;anna${i}@acme.se;Acme ${i % 50}`);
  const [header, ...data] = parseCsv(lines.join('\n'));
  const recs = rowsToRecords(data, mapHeaders(header!, IMPORT_FIELDS.contacts, 'contacts'));
  assert.equal(recs.length, 12000);
  assert.deepEqual(recs[11999], { company: 'Acme 49', first_name: 'Anna11999', last_name: 'Svensson', email: 'anna11999@acme.se' });
});
