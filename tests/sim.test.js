const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/sim.js');
const vicino = (a, b, t = 1) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);

test('ammortamento francese e italiano', () => {
  const f = S.ammortamento(150000, 240, 3.5);
  vicino(f.primaRata, 869.94, 0.01);
  vicino(f.punti.at(-1).residuo, 0, 0.01);
  const i = S.ammortamento(120000, 120, 6, 'italiano');
  vicino(i.primaRata, 1600, 0.01);
  vicino(i.ultimaRata, 1005, 0.01);
  vicino(i.interessi, 36300);
  assert.strictEqual(S.ammortamento(1200, 12, 0).interessi, 0);
});

test('TAEG', () => {
  const rata = S.ammortamento(10000, 36, 7).primaRata;
  vicino(S.taeg(10000, 0, rata, 36), 7.23, 0.01);
  assert.ok(S.taeg(10000, 200, rata, 36) > 8);
});

test('accumulo e risparmio IRPEF', () => {
  assert.strictEqual(S.accumulo(1000, 100, 2, 0).at(-1).capitale, 3400);
  vicino(S.accumulo(1000, 0, 10, 5).at(-1).capitale, 1628.89, 0.01);
  assert.strictEqual(S.risparmioIrpef(1200, 33), 396);
  assert.strictEqual(S.risparmioIrpef(9000, 43), 2279);
});

test('indipendenza con e senza pensione', () => {
  const p = { patrimonio: 0, risparmio: 1000, speseMensili: 2000, pensione: 0, eta: 40, etaPensione: 67, prelievo: 4, rendimento: 3, debiti: 0 };
  assert.strictEqual(S.capitaleNecessario(p), 600000);
  assert.ok(S.capitaleNecessario({ ...p, pensione: 1200 }) < 600000);
  assert.strictEqual(S.capitaleNecessario({ ...p, pensione: 1200, eta: 67 }), 240000);
  assert.ok(S.fire({ ...p, pensione: 1200 }).anni < S.fire(p).anni);
  assert.strictEqual(S.fire({ ...p, risparmio: 0 }).anni, null);
});

test('punteggio di salute', () => {
  const s = S.salute({ entrate: 2000, libero: 200, versamenti: 200, rate: 0, mesiCoperti: 3, mesiObiettivo: 6, progressoFire: 0 });
  assert.strictEqual(s.totale, 25 + 13 + 25);
  assert.strictEqual(S.salute({ entrate: 0 }), null);
});
