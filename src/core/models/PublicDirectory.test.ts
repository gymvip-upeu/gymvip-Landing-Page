import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPublishedDirectory, platformWhatsAppUrl } from './PublicDirectory';

test('counts only distinct public organizations and their published branches', () => {
  const gym = { id: 'one', name: 'Gimnasio Uno', branches: [{ id: 'a', name: 'Centro', city: 'Lima' }] };
  const directory = readPublishedDirectory([gym, gym, { id: 'two', name: 'Gimnasio Dos', branches: [] }]);
  assert.equal(directory.gyms.length, 2);
  assert.equal(directory.branchCount, 1);
  assert.deepEqual(directory.cities, ['Lima']);
});

test('empty publication is a real zero and never a seeded customer count', () => {
  assert.deepEqual(readPublishedDirectory([]), { gyms: [], branchCount: 0, cities: [] });
});

test('invalid response cannot become a successful zero', () => {
  for (const response of [null, {}, { content: [] }, [{ name: 'Sin identificador' }]]) {
    assert.throws(() => readPublishedDirectory(response));
  }
});

test('deduplicates legacy branches without identifiers within their organization', () => {
  const branch = { name: 'Centro', city: 'Lima', district: 'Centro', address: 'Dirección publicada' };
  const directory = readPublishedDirectory([
    { id: 'one', name: 'Uno', branches: [branch, branch] },
    { id: 'two', name: 'Dos', branches: [branch] },
  ]);
  assert.equal(directory.branchCount, 2);
});

test('keeps public names as plain content and supports identifier-based ficha links', () => {
  const directory = readPublishedDirectory([{ id: 'gym/one', name: '<b>Gimnasio</b>', branches: [] }]);
  assert.equal(directory.gyms[0].name, '<b>Gimnasio</b>');
  assert.equal(directory.gyms[0].href, '/gimnasios/ficha?gym=gym%2Fone');
});

test('omits platform WhatsApp unless an explicit international phone is configured', () => {
  for (const input of [undefined, '', '999999999', 'https://wa.me/51999999999', 'javascript:alert(1)']) {
    assert.equal(platformWhatsAppUrl(input), null);
  }
  assert.match(platformWhatsAppUrl('+51 999 888 777')!, /^https:\/\/wa.me\/51999888777\?text=/);
});
