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
  const m = mapHeaders(['Företag', 'Förnamn', 'Efternamn', 'E-post', 'Okänd'], ['company', 'name', 'first_name', 'last_name', 'email'], 'contacts');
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

test('parseCsv: tab-separated (Excel "Unicode text")', () => {
  assert.deepEqual(parseCsv('Company Name\tWebsite\nAcme AB\tacme.se\n'), [['Company Name', 'Website'], ['Acme AB', 'acme.se']]);
});

test('mapHeaders: export headers from HubSpot/Attio/Excel', () => {
  const fields = ['name', 'domain', 'org_number', 'industry', 'employees', 'city', 'country', 'phone', 'linkedin_url', 'notes'];
  assert.deepEqual(mapHeaders(['Record ID', 'Company name', 'Company Domain Name', 'Number of Employees', 'City'], fields), { name: 1, domain: 2, employees: 3, city: 4 });
  assert.deepEqual(mapHeaders(['"Organisation"', 'Webbadress', 'Org.nr'], fields), { name: 0, domain: 1, org_number: 2 });
  assert.deepEqual(mapHeaders(['\uFEFFKundnamn *', 'Ort'], fields), { name: 0, city: 1 });
  assert.deepEqual(mapHeaders(['Företagsnamn (juridiskt)', 'Hemsida'], fields), { name: 0, domain: 1 });
});

test('mapHeaders: contacts with full name and email address', () => {
  const fields = ['company', 'first_name', 'last_name', 'email', 'phone', 'title', 'linkedin_url', 'notes', 'name'];
  assert.deepEqual(mapHeaders(['Full Name', 'Email Address', 'Company', 'Job Title'], fields, 'contacts'), { company: 2, email: 1, title: 3, name: 0 });
});
