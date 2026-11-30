import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapHeaders, parseCsv } from './csv.ts';
import { normalizeDomain, parseAmount } from './normalize.ts';

test('parseCsv: kommatecken, citat och radbrytning i fält', () => {
  const rows = parseCsv('﻿namn,domän\n"Acme, AB",acme.se\n"Rad\nett","sa ""hej"""\n\n');
  assert.deepEqual(rows, [['namn', 'domän'], ['Acme, AB', 'acme.se'], ['Rad\nett', 'sa "hej"']]);
});

test('parseCsv: semikolon (svensk Excel) och CRLF', () => {
  assert.deepEqual(parseCsv('Förnamn;E-post\r\nAnna;anna@x.se\r\n'), [['Förnamn', 'E-post'], ['Anna', 'anna@x.se']]);
});

test('mapHeaders: svenska och engelska rubriker, ingen kolumn används två gånger', () => {
  const m = mapHeaders(['Företag', 'Förnamn', 'Efternamn', 'E-post', 'Okänd'], ['company', 'name', 'first_name', 'last_name', 'email']);
  assert.deepEqual(m, { company: 0, first_name: 1, last_name: 2, email: 3 });
});

test('normalizeDomain', () => {
  assert.equal(normalizeDomain('https://www.Acme.se/om-oss?x=1'), 'acme.se');
  assert.equal(normalizeDomain('acme.co.uk:443'), 'acme.co.uk');
  assert.equal(normalizeDomain('inte en domän'), null);
  assert.equal(normalizeDomain(''), null);
});

test('parseAmount', () => {
  assert.equal(parseAmount('1 250 000'), 1250000);
  assert.equal(parseAmount('1.250.000,50'), 1250000.5);
  assert.equal(parseAmount('99,5 kr'), 99.5);
  assert.equal(parseAmount(''), null);
  assert.equal(parseAmount('-5'), null);
  assert.equal(parseAmount('abc'), null);
});
