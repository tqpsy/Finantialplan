const test = require('node:test');
const assert = require('node:assert');
const { datiVuoti, normalizza } = require('../js/model.js');
const C = require('../js/calc.js');

function esempio() {
  const d = datiVuoti();
  d.conti = [{ saldo: 5000 }, { saldo: 200 }];
  d.investimenti = [{ tipo: 'pac', valore: 10000, mensile: 200 }, { tipo: 'pensione', valore: 8000, mensile: 100 }];
  d.beni = [{ valore: 150000 }];
  d.debiti = [{ residuo: 90000, tasso: 3, rata: 600 }];
  d.bollette = [{ importo: 120, ogni: '2' }, { importo: 600, ogni: '12' }];
  d.buste = [{ mese: '2026-10', netto: 2000 }, { mese: '2026-11', netto: 2000 }, { mese: '2026-12', netto: 2000 }, { mese: '2026-12', netto: 1800 }];
  d.impostazioni.speseVita = 700;
  return d;
}

test('patrimonio e liquidità', () => {
  assert.strictEqual(C.liquidita(esempio()), 5200);
  assert.strictEqual(C.patrimonioNetto(esempio()), 5200 + 18000 + 150000 - 90000);
});

test('bilancio mensile, con tredicesima nella media', () => {
  const f = C.flussoMensile(esempio());
  assert.strictEqual(f.bollette, 110);
  assert.strictEqual(f.entrate, 2600);
  assert.strictEqual(f.libero, 2600 - 600 - 110 - 700 - 300);
});

test('piano del debito', () => {
  assert.strictEqual(C.pianoDebito({ residuo: 1200, tasso: 0, rata: 100 }).mesi, 12);
  const p = C.pianoDebito({ residuo: 100000, tasso: 3, rata: 554.6 });
  assert.strictEqual(p.mesi, 240);
  assert.ok(Math.abs(p.interessi - 33103) < 50);
  assert.strictEqual(C.pianoDebito({ residuo: 100000, tasso: 12, rata: 500 }), null);
});

test('obiettivo con scadenza', () => {
  const r = C.obiettivo({ target: 1500, accantonato: 300, scadenza: '2027-06' }, '2026-12');
  assert.deepStrictEqual(r, { manca: 1200, progresso: 0.2, alMese: 200 });
});

test('indipendenza finanziaria esclude la pensione', () => {
  const fi = C.indipendenza(esempio());
  assert.strictEqual(fi.capitale, 10000);
  assert.strictEqual(fi.target, (810 * 12) / 0.04 + 90000);
  assert.ok(fi.anni > 0 && fi.anni < 40);
  assert.strictEqual(C.indipendenza(datiVuoti()), null);
});

test('spese di vita ricavate dai saldi', () => {
  const d = esempio();
  d.storico = [{ mese: '2026-11', liquidita: 4000 }, { mese: '2026-12', liquidita: 5200 }];
  assert.strictEqual(C.speseDaSaldi(d), 4000 + 3800 - 1010 - 5200);
});

test('rendimento medio pesato', () => {
  assert.strictEqual(C.rendimentoMedio([{ valore: 3000, rendimento: 2 }, { valore: 1000, rendimento: 6 }, { valore: 500, rendimento: '' }]), 3);
  assert.strictEqual(C.rendimentoMedio([{ valore: 100 }]), null);
  assert.strictEqual(C.rendimentoMedio([{ valore: 0, rendimento: 5 }]), 5);
});

test('mesi alla scadenza', () => {
  assert.strictEqual(C.mesiResidui('2036-12', '2026-12'), 120);
  assert.strictEqual(C.mesiResidui('2026-01', '2026-12'), 0);
  assert.strictEqual(C.mesiResidui('', '2026-12'), null);
});

test('importazione', () => {
  assert.throws(() => normalizza({ foo: 1 }));
  assert.throws(() => normalizza({ versione: 1, conti: 'x' }));
  assert.deepStrictEqual(normalizza({ versione: 1 }), datiVuoti());
});

test('luce e gas: media separata e unione per mese', () => {
  const d = esempio();
  d.utenze = C.inserisciUtenza([], { mese: '2026-12', luce: 80, gas: '' });
  d.utenze = C.inserisciUtenza(d.utenze, { mese: '2026-11', luce: 60, gas: 100 });
  d.utenze = C.inserisciUtenza(d.utenze, { mese: '2026-12', luce: '', gas: 140 });
  assert.deepStrictEqual(d.utenze, [{ mese: '2026-11', luce: 60, gas: 100 }, { mese: '2026-12', luce: 80, gas: 140 }]);
  assert.strictEqual(C.mediaUtenza(d, 'luce'), 70);
  assert.strictEqual(C.mediaUtenza(d, 'gas'), 120);
  assert.strictEqual(C.bolletteMensili(d), 110 + 70 + 120);
});
