// Calcoli dei simulatori: funzioni pure.
(function (root) {
  const LIMITE_DEDUZIONE = 5300; // contributi deducibili all'anno, dal 2026
  const mensileDaAnnuo = (percento) => Math.pow(1 + percento / 100, 1 / 12) - 1;

  // Ammortamento mese per mese; tipo 'francese' (rata costante) o 'italiano' (quota capitale costante).
  function ammortamento(importo, mesi, tasso, tipo = 'francese') {
    const r = tasso / 100 / 12;
    const rataFissa = r === 0 ? importo / mesi : (importo * r) / (1 - Math.pow(1 + r, -mesi));
    let residuo = importo, interessi = 0, primaRata = 0, ultimaRata = 0;
    const punti = [{ mese: 0, residuo, interessi }];
    for (let m = 1; m <= mesi; m++) {
      const quotaInteressi = residuo * r;
      const quotaCapitale = tipo === 'italiano' ? importo / mesi : rataFissa - quotaInteressi;
      residuo = Math.max(0, residuo - quotaCapitale);
      interessi += quotaInteressi;
      ultimaRata = quotaCapitale + quotaInteressi;
      if (m === 1) primaRata = ultimaRata;
      if (m % 12 === 0 || m === mesi) punti.push({ mese: m, residuo, interessi });
    }
    return { primaRata, ultimaRata, interessi, totale: importo + interessi, punti };
  }

  // TAEG: tasso annuo che rende il valore attuale delle rate pari al netto ricevuto.
  function taeg(importo, spese, rata, mesi) {
    const netto = importo - spese;
    if (netto <= 0 || rata * mesi <= netto) return 0;
    let basso = 0, alto = 1;
    for (let i = 0; i < 100; i++) {
      const r = (basso + alto) / 2;
      const valore = (rata * (1 - Math.pow(1 + r, -mesi))) / r;
      if (valore > netto) basso = r; else alto = r;
    }
    return (Math.pow(1 + basso, 12) - 1) * 100;
  }

  // Capitale anno per anno con versamenti a fine mese.
  function accumulo(iniziale, mensile, anni, rendimento) {
    const r = mensileDaAnnuo(rendimento);
    let capitale = iniziale;
    const punti = [{ anno: 0, capitale, versato: iniziale }];
    for (let m = 1; m <= anni * 12; m++) {
      capitale = capitale * (1 + r) + mensile;
      if (m % 12 === 0) punti.push({ anno: m / 12, capitale, versato: iniziale + mensile * m });
    }
    return punti;
  }

  const risparmioIrpef = (volontarioAnnuo, aliquota) =>
    (Math.min(volontarioAnnuo, LIMITE_DEDUZIONE) * aliquota) / 100;

  // Capitale necessario per smettere di lavorare a una certa età, con pensione pubblica da etaPensione.
  // Prima della pensione copre tutte le spese; dopo, solo la parte scoperta (regola del prelievo).
  function capitaleNecessario({ speseMensili, pensione, eta, etaPensione, prelievo, rendimento, debiti }) {
    const annue = speseMensili * 12;
    const scoperte = Math.max(0, annue - pensione * 12) / (prelievo / 100);
    if (!pensione) return annue / (prelievo / 100) + debiti;
    const anni = Math.max(0, etaPensione - eta), r = rendimento / 100;
    const sconto = Math.pow(1 + r, -anni);
    const ponte = r === 0 ? annue * anni : (annue * (1 - sconto)) / r;
    return ponte + scoperte * sconto + debiti;
  }

  function fire(p) {
    const r = mensileDaAnnuo(p.rendimento);
    let capitale = p.patrimonio, anni = null;
    const punti = [];
    for (let m = 0; m <= 720; m++) {
      const target = capitaleNecessario({ ...p, eta: p.eta + m / 12 });
      if (anni === null && capitale >= target) anni = m / 12;
      if (m % 12 === 0) {
        punti.push({ anno: m / 12, capitale, target });
        if (anni !== null && m / 12 >= anni + 3) break;
        if (anni === null && m >= 600) break;
      }
      capitale = capitale * (1 + r) + p.risparmio;
    }
    return { anni, target: capitaleNecessario(p), punti };
  }

  // Punteggio 0–100: quattro aspetti da 25 punti ciascuno.
  function salute({ entrate, libero, versamenti, rate, mesiCoperti, mesiObiettivo, progressoFire }) {
    if (!(entrate > 0)) return null;
    const limita = (v) => Math.max(0, Math.min(1, v || 0));
    const voci = [
      ['Tasso di risparmio', limita((libero + versamenti) / entrate / 0.2)],
      ['Riserva di emergenza', limita(mesiCoperti / mesiObiettivo)],
      ['Peso delle rate', limita(1 - rate / entrate / 0.4)],
      ['Indipendenza finanziaria', limita(progressoFire)],
    ].map(([nome, q]) => ({ nome, punti: Math.round(q * 25) }));
    return { totale: voci.reduce((t, v) => t + v.punti, 0), voci };
  }

  const api = { LIMITE_DEDUZIONE, ammortamento, taeg, accumulo, risparmioIrpef, capitaleNecessario, fire, salute };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Sim = api;
})(this);
