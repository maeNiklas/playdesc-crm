import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addresses, matchMessage, stripQuoted, type MailMessage } from './parse.ts';

test('addresses parses display names and dedupes', () => {
  assert.deepEqual(addresses('Anna Svensson <Anna@Acme.se>, b@y.com, "X" <anna@acme.se>'), ['anna@acme.se', 'b@y.com']);
  assert.deepEqual(addresses(null), []);
});

test('stripQuoted removes replies in English and Swedish', () => {
  assert.equal(stripQuoted('Hej!\nLåter bra.\n\nDen 3 nov. 2026 kl. 10:00 skrev Anna <a@b.se>:\n> gammalt'), 'Hej!\nLåter bra.');
  assert.equal(stripQuoted('Thanks\n\nOn Mon, Nov 3, 2026 at 10:00 Anna wrote:\n> old'), 'Thanks');
  assert.equal(stripQuoted('Ok\n\nFrom: Anna\nSent: Monday\nSubject: x'), 'Ok');
  assert.equal(stripQuoted('a'.repeat(10), 5), 'aaaaa…');
});

const msg = (from: string, to: string, cc = ''): MailMessage => ({
  providerId: '1', messageId: '<m@x>', from: addresses(from), to: addresses(to), cc: addresses(cc), subject: 's', date: '2026-11-30T10:00:00Z', body: null,
});

test('matchMessage picks the right contact and direction', () => {
  const contacts = new Map([['anna@acme.se', { id: 'c1', company_id: 'co1' }], ['bo@acme.se', { id: 'c2', company_id: 'co1' }]]);
  const own = new Set(['niklas@mindwile.com', 'niklas@mindwile.se']);
  assert.deepEqual(matchMessage(msg('anna@acme.se', 'niklas@mindwile.se'), contacts, own), { contact: { id: 'c1', company_id: 'co1' }, direction: 'in' });
  assert.deepEqual(matchMessage(msg('niklas@mindwile.com', 'x@other.se', 'bo@acme.se'), contacts, own), { contact: { id: 'c2', company_id: 'co1' }, direction: 'out' });
  assert.equal(matchMessage(msg('news@shop.se', 'niklas@mindwile.com'), contacts, own), null);
});
