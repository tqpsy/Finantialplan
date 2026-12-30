// Calcoli dei simulatori: funzioni pure.
(function (root) {
  const LIMITE_DEDUZIONE = 5300; // contributi deducibili all'anno, dal 2026
  const mensileDaAnnuo = (percento) => Math.pow(1 + percento / 100, 1 / 12) - 1;

  // Ammortamento mese per mese; tipo 'francese' (rata costante) o 'italiano' (quota capitale costante).
  // tasso: numero (fisso) oppure funzione del mese (variabile). La rata francese viene ricalcolata
  // sul debito residuo e sui mesi mancanti ogni volta che il tasso cambia.
  function ammortamento(importo, mesi, tasso, tipo = 'francese') {
    const tassoDi = typeof tasso === 'function' ? tasso : () => tasso;
    let residuo = importo, interessi = 0, primaRata = 0, ultimaRata = 0, rataMax = 0;
    let tassoPrec = null, rataFissa = 0;
    const punti = [{ mese: 0, residuo, interessi, rata: 0 }];
    for (let m = 1; m <= mesi; m++) {
      const t = tassoDi(m), r = t / 100 / 12;
      if (t !== tassoPrec) {
        const n = mesi - m + 1;
        rataFissa = r === 0 ? residuo / n : (residuo * r) / (1 - Math.pow(1 + r, -n));
        tassoPrec = t;
      }
      const quotaInteressi = residuo * r;
      const quotaCapitale = tipo === 'italiano' ? importo / mesi : rataFissa - quotaInteressi;
      residuo = Math.max(0, residuo - quotaCapitale);
      interessi += quotaInteressi;
      ultimaRata = quotaCapitale + quotaInteressi;
      if (m === 1) primaRata = ultimaRata;
      rataMax = Math.max(rataMax, ultimaRata);
      if (m % 12 === 0 || m === mesi) punti.push({ mese: m, residuo, interessi, rata: ultimaRata });
    }
    punti[0].rata = primaRata;
    return { primaRata, ultimaRata, rataMax, interessi, totale: importo + interessi, punti };
  }

  // Scenario di tasso variabile: rivisto ogni anno, si muove di 'variazione' punti
  // in modo graduale in 'anni' anni, poi resta fermo. tetto = 0: nessun limite (CAP).
  function scenarioTasso({ tasso, variazione, anni, tetto }) {
    return (mese) => {
      const anno = Math.floor((mese - 1) / 12);
      const t = Math.max(0, tasso + variazione * Math.min(1, anno / Math.max(1, anni)));
      return tetto > 0 ? Math.min(t, tetto) : t;
    };
  }

  // Coefficienti di trasformazione (%) per le pensioni dal 2027: decreto direttoriale 16 ottobre 2026.
  const COEFFICIENTI = { 57: 4.153, 58: 4.254, 59: 4.361, 60: 4.475, 61: 4.596, 62: 4.725, 63: 4.863, 64: 5.009,
    65: 5.166, 66: 5.334, 67: 5.514, 68: 5.707, 69: 5.914, 70: 6.139, 71: 6.382 };

  // Metodo contributivo, tutto in euro di oggi (crescite "reali", al netto dell'inflazione).
  function inps({ montante, ral, crescita, aliquota, rivalutazione, eta, etaPensione, anniContributi }) {
    const anni = Math.max(0, Math.round(etaPensione - eta));
    const g = crescita / 100, r = rivalutazione / 100;
    let m = montante, stipendio = ral;
    const punti = [{ anno: 0, montante: m, versato: montante }];
    let versato = montante;
    for (let a = 1; a <= anni; a++) {
      const contributo = (stipendio * aliquota) / 100;
      m = m * (1 + r) + contributo;
      versato += contributo;
      stipendio *= 1 + g;
      punti.push({ anno: a, montante: m, versato });
    }
    const coefficiente = COEFFICIENTI[Math.max(57, Math.min(71, Math.round(etaPensione)))];
    const annua = (m * coefficiente) / 100;
    const ultimoStipendio = anni ? stipendio / (1 + g) : ral;
    return { montante: m, coefficiente, annua, mensile: annua / 13, anniContributi: anniContributi + anni,
      sostituzione: ultimoStipendio > 0 ? annua / ultimoStipendio : 0, punti };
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

  // Capitale nel tempo con versamenti a fine mese. I punti sono equidistanti: ogni mese per le
  // durate brevi, altrimenti il passo più lungo (fino a un anno) che cade esattamente sulla fine.
  function accumuloMesi(iniziale, mensile, mesi, rendimento) {
    const r = mensileDaAnnuo(rendimento);
    const mcd = (a, b) => (b ? mcd(b, a % b) : a);
    const passo = mesi <= 24 ? 1 : mcd(mesi, 12);
    let capitale = iniziale;
    const punti = [{ mese: 0, anno: 0, capitale, versato: iniziale }];
    for (let m = 1; m <= mesi; m++) {
      capitale = capitale * (1 + r) + mensile;
      if (m % passo === 0) punti.push({ mese: m, anno: m / 12, capitale, versato: iniziale + mensile * m });
    }
    return punti;
  }
  const accumulo = (iniziale, mensile, anni, rendimento) => accumuloMesi(iniziale, mensile, anni * 12, rendimento);
  const capitaleDopo = (iniziale, mensile, mesi, rendimento) => accumuloMesi(iniziale, mensile, mesi, rendimento).at(-1).capitale;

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

  const api = { LIMITE_DEDUZIONE, COEFFICIENTI, capitaleDopo, scenarioTasso, inps, ammortamento, taeg, accumulo, accumuloMesi, risparmioIrpef, capitaleNecessario, fire, salute };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Sim = api;
})(this);
