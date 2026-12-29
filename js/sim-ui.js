// Pagine dei simulatori. Ognuno parte dai dati dell'utente; i cursori non modificano l'archivio.
(function () {
  const { el, euro, numero, percento, statistiche, eroe, riquadro, righe, grafico } = UI;

  // Cursore + casella per scrivere il valore esatto.
  const c = (key, label, min, max, step, unita = '') => ({ key, label, min, max, step, unita });
  const s = (key, label, opzioni) => ({ key, label, opzioni });

  const anni = (punti) => punti.map((p) => p.anno + ' a.');
  const arrotonda = (v) => Math.round(v * 100) / 100;

  const SIMULATORI = {
    fire: {
      icona: '🔥', titolo: 'Indipendenza finanziaria', testo: 'Quando puoi vivere del tuo capitale, anche con la pensione.',
      campi: [c('patrimonio', 'Capitale investito oggi', 0, 1000000, 1000, '€'), c('risparmio', 'Investimento mensile', 0, 5000, 50, '€'),
        c('speseMensili', 'Spese mensili da coprire', 300, 8000, 50, '€'), c('debiti', 'Debiti da estinguere', 0, 500000, 1000, '€'),
        c('rendimento', 'Rendimento annuo, al netto dell’inflazione', 0, 8, 0.1, '%'), c('prelievo', 'Prelievo annuo', 2, 6, 0.1, '%'),
        c('eta', 'La tua età', 18, 75, 1, 'anni'), c('pensione', 'Pensione pubblica attesa al mese (0 = ignora)', 0, 4000, 50, '€'),
        c('etaPensione', 'Età della pensione', 60, 75, 1, 'anni')],
      iniziali(d) {
        const f = Calc.flussoMensile(d), fi = Calc.indipendenza(d);
        return { patrimonio: fi ? fi.capitale : 0, risparmio: fi ? fi.mensile : 500, speseMensili: f.vita + f.bollette || 1500,
          debiti: Calc.totaleDebiti(d), rendimento: d.impostazioni.rendimento, prelievo: d.impostazioni.prelievo || 4,
          eta: 35, pensione: 0, etaPensione: 67 };
      },
      esito(v) {
        const r = Sim.fire(v);
        return [eroe('Indipendenza finanziaria tra', r.anni === null ? 'oltre 50 anni' : numero(r.anni) + ' anni',
          r.anni === null ? null : `a circa ${Math.round(v.eta + r.anni)} anni, nel ${new Date().getFullYear() + Math.round(r.anni)}`,
          [['capitale necessario oggi', euro(r.target)], ['capitale attuale', euro(v.patrimonio)],
            ['completamento', percento(r.target > 0 ? Math.min(1, v.patrimonio / r.target) : 1)]]),
        riquadro('Capitale e traguardo', grafico([
          { nome: 'Capitale', valori: r.punti.map((p) => p.capitale) },
          { nome: 'Traguardo', valori: r.punti.map((p) => p.target) }], anni(r.punti), 'Crescita del capitale rispetto al traguardo'))];
      },
      nota: 'Valori in euro di oggi. La pensione pubblica va stimata sul sito INPS (“La mia pensione futura”).',
    },
    pac: {
      icona: '📊', titolo: 'Piano di accumulo', testo: 'Quanto cresce un versamento mensile, confrontato con tutto subito.',
      campi: [c('iniziale', 'Capitale iniziale', 0, 200000, 500, '€'), c('mensile', 'Versamento mensile', 0, 3000, 10, '€'),
        c('durata', 'Durata', 1, 40, 1, 'anni'), c('rendimento', 'Rendimento annuo atteso', 0, 12, 0.1, '%'),
        c('inflazione', 'Inflazione annua', 0, 6, 0.1, '%')],
      iniziali(d) {
        const pac = d.investimenti.filter((i) => i.tipo === 'pac');
        return { iniziale: pac.reduce((t, i) => t + (Number(i.valore) || 0), 0),
          mensile: pac.reduce((t, i) => t + (Number(i.mensile) || 0), 0) || 200, durata: 20, rendimento: 6, inflazione: 2 };
      },
      esito(v) {
        const scenario = (delta) => Sim.accumulo(v.iniziale, v.mensile, v.durata, v.rendimento + delta);
        const base = scenario(0), fine = base.at(-1);
        const subito = Sim.accumulo(fine.versato, 0, v.durata, v.rendimento).at(-1).capitale;
        return [eroe('Capitale finale', euro(fine.capitale), `dopo ${v.durata} anni, versando ${euro(fine.versato)}`,
          [['prudente (−2 punti)', euro(scenario(-2).at(-1).capitale)], ['ottimista (+2 punti)', euro(scenario(2).at(-1).capitale)],
            ['in euro di oggi', euro(fine.capitale / Math.pow(1 + v.inflazione / 100, v.durata))]]),
        riquadro('Crescita nel tempo', grafico([
          { nome: 'Capitale', valori: base.map((p) => p.capitale) },
          { nome: 'Versato', valori: base.map((p) => p.versato) }], anni(base), 'Capitale e versamenti nel tempo')),
        riquadro('Tutto subito o a rate?', righe([['A rate (PAC)', euro(fine.capitale)], ['Tutto il primo giorno (PIC)', euro(subito)]]),
          el('p', { class: 'nota' }, 'A parità di totale investito e con rendimento costante; nella realtà il PAC riduce il rischio di entrare nel momento sbagliato.'))];
      },
      nota: 'Rendimenti lordi: tasse e costi non sono inclusi.',
    },
    pensione: {
      icona: '📈', titolo: 'Fondo pensione', testo: 'Capitale a scadenza, rendita e risparmio IRPEF.',
      campi: [c('montante', 'Posizione attuale', 0, 300000, 500, '€'), c('volontario', 'Tuo versamento mensile', 0, 1000, 10, '€'),
        c('azienda', 'TFR e contributo azienda al mese', 0, 800, 5, '€'), c('durata', 'Anni alla pensione', 1, 45, 1, 'anni'),
        c('rendimento', 'Rendimento annuo atteso', 0, 10, 0.1, '%'), c('inflazione', 'Inflazione annua', 0, 6, 0.1, '%'),
        s('aliquota', 'Il tuo scaglione IRPEF', { 23: '23% (fino a 28.000 €)', 33: '33% (28.001–50.000 €)', 43: '43% (oltre 50.000 €)' })],
      iniziali(d) {
        const fondi = d.investimenti.filter((i) => i.tipo === 'pensione');
        return { montante: fondi.reduce((t, i) => t + (Number(i.valore) || 0), 0),
          volontario: fondi.reduce((t, i) => t + (Number(i.mensile) || 0), 0) || 50, azienda: 100,
          durata: 30, rendimento: 4, inflazione: 2, aliquota: 33 };
      },
      esito(v) {
        const punti = Sim.accumulo(v.montante, v.volontario + v.azienda, v.durata, v.rendimento), fine = punti.at(-1);
        const reale = fine.capitale / Math.pow(1 + v.inflazione / 100, v.durata);
        const irpef = Sim.risparmioIrpef(v.volontario * 12, Number(v.aliquota));
        return [eroe('Capitale alla pensione', euro(fine.capitale), `${euro(reale)} in euro di oggi`,
          [['rendita mensile indicativa (4%, euro di oggi)', euro((reale * 0.04) / 12)], ['risparmio IRPEF all’anno', euro(irpef)],
            ['risparmio IRPEF totale', euro(irpef * v.durata)]]),
        riquadro('Crescita nel tempo', grafico([
          { nome: 'Capitale', valori: punti.map((p) => p.capitale) },
          { nome: 'Versato', valori: punti.map((p) => p.versato) }], anni(punti), 'Capitale del fondo pensione nel tempo'))];
      },
      nota: `Deducibili fino a ${euro(Sim.LIMITE_DEDUZIONE)} all’anno (contributi tuoi e dell’azienda, TFR escluso): qui il risparmio è calcolato solo sul tuo versamento. La rendita reale dipende dalle condizioni del fondo.`,
    },
    mutuo: {
      icona: '🏠', titolo: 'Mutuo', testo: 'Rata, interessi e piano francese o italiano.',
      campi: [c('importo', 'Importo', 10000, 600000, 1000, '€'), c('durata', 'Durata', 1, 30, 1, 'anni'),
        c('tasso', 'Tasso annuo', 0, 10, 0.05, '%'), s('tipo', 'Tipo di piano', { francese: 'Francese (rata costante)', italiano: 'Italiano (rata che scende)' })],
      iniziali(d) {
        const m = d.debiti.find((x) => x.tipo === 'mutuo'), p = m && Calc.pianoDebito(m);
        return { importo: m ? m.residuo : 150000, durata: p ? Math.max(1, Math.round(p.mesi / 12)) : 20,
          tasso: m ? Number(m.tasso) || 0 : 3.5, tipo: 'francese' };
      },
      esito(v) {
        const a = Sim.ammortamento(v.importo, v.durata * 12, v.tasso, v.tipo), entrate = Calc.redditoMensile(UI.dati());
        const punti = a.punti.map((p) => ({ ...p, anno: arrotonda(p.mese / 12) }));
        return [eroe(v.tipo === 'italiano' ? 'Prima rata mensile' : 'Rata mensile', euro(a.primaRata, 2),
          v.tipo === 'italiano' ? `ultima rata ${euro(a.ultimaRata, 2)}` : `per ${v.durata} anni`,
          [['totale pagato', euro(a.totale)], ['interessi', euro(a.interessi)],
            ['rata sul tuo reddito', entrate ? percento(a.primaRata / entrate) : '—']]),
        riquadro('Debito nel tempo', grafico([
          { nome: 'Debito residuo', valori: punti.map((p) => p.residuo) },
          { nome: 'Interessi pagati', valori: punti.map((p) => p.interessi) }], anni(punti), 'Debito residuo e interessi nel tempo'))];
      },
      impegno: (v) => ({ tipo: 'mutuo', nome: 'Mutuo simulato', residuo: v.importo, tasso: v.tasso,
        rata: arrotonda(Sim.ammortamento(v.importo, v.durata * 12, v.tasso, v.tipo).primaRata) }),
      nota: 'Spese di perizia, istruttoria e assicurazione escluse.',
    },
    prestito: {
      icona: '💳', titolo: 'Prestito personale', testo: 'Rata, TAEG con le spese e confronto tra durate.',
      campi: [c('importo', 'Importo richiesto', 500, 75000, 500, '€'), c('mesi', 'Durata', 6, 120, 6, 'mesi'),
        c('tasso', 'TAN', 0, 20, 0.1, '%'), c('spese', 'Spese iniziali (istruttoria, ecc.)', 0, 2000, 10, '€')],
      iniziali: () => ({ importo: 10000, mesi: 36, tasso: 7, spese: 0 }),
      esito(v) {
        const a = Sim.ammortamento(v.importo, v.mesi, v.tasso);
        return [eroe('Rata mensile', euro(a.primaRata, 2), `per ${v.mesi} mesi`,
          [['TAEG stimato', numero(Sim.taeg(v.importo, v.spese, a.primaRata, v.mesi), 2) + '%'],
            ['interessi', euro(a.interessi)], ['totale con spese', euro(a.totale + v.spese)]]),
        riquadro('Confronto durate', righe([24, 36, 48, 60, 84].map((m) => {
          const x = Sim.ammortamento(v.importo, m, v.tasso);
          return [m + ' mesi', euro(x.primaRata, 2) + ' al mese', 'interessi ' + euro(x.interessi)];
        })))];
      },
      impegno: (v) => ({ tipo: 'prestito', nome: 'Prestito simulato', residuo: v.importo, tasso: v.tasso,
        rata: arrotonda(Sim.ammortamento(v.importo, v.mesi, v.tasso).primaRata) }),
      nota: 'Il TAEG include solo le spese inserite qui.',
    },
  };

  const stato = {}; // valori dei cursori, finché l'app è aperta

  function controllo(campo, valori, cambia) {
    if (campo.opzioni) {
      return el('label', { class: 'cursore' }, campo.label, el('select', { name: campo.key,
        onchange: (e) => { valori[campo.key] = e.target.value; cambia(); } },
        Object.entries(campo.opzioni).map(([k, t]) => el('option', { value: k, selected: String(valori[campo.key]) === k }, t))));
    }
    const limita = (v) => Math.max(campo.min, Math.min(campo.unita === '€' ? 1e9 : campo.max, Number(v) || 0));
    const attr = { min: campo.min, step: 'any', value: arrotonda(valori[campo.key]) };
    const casella = el('input', { ...attr, type: 'number', name: campo.key, inputmode: 'decimal', 'aria-label': campo.label });
    const barra = el('input', { ...attr, type: 'range', max: Math.max(campo.max, valori[campo.key]), step: campo.step, 'aria-label': campo.label });
    barra.value = valori[campo.key];
    barra.addEventListener('input', () => { valori[campo.key] = Number(barra.value); casella.value = barra.value; cambia(); });
    casella.addEventListener('change', () => {
      valori[campo.key] = limita(casella.value);
      casella.value = valori[campo.key];
      barra.max = Math.max(campo.max, valori[campo.key]); barra.value = valori[campo.key]; cambia();
    });
    return el('div', { class: 'cursore' }, el('div', {}, el('span', {}, campo.label),
      el('span', { class: 'valore' }, casella, campo.unita)), barra);
  }

  function pagina(id, dati, azioni) {
    if (!id) {
      return [el('p', { class: 'etichetta' }, 'Strumenti per pianificare'), el('h2', { class: 'titolone' }, 'I tuoi simulatori'),
        el('div', { class: 'hub' }, Object.entries(SIMULATORI).map(([k, m]) => el('button', { type: 'button', onclick: () => azioni.apri(k) },
          el('span', { class: 'icona' }, m.icona), el('strong', {}, m.titolo), el('span', {}, m.testo))))];
    }
    const m = SIMULATORI[id];
    UI.dati = () => dati;
    const valori = stato[id] || (stato[id] = m.iniziali(dati));
    const testa = el('div'), corpo = el('div');
    const cambia = () => {
      const [primo, ...resto] = m.esito(valori);
      testa.replaceChildren(primo); corpo.replaceChildren(...resto);
    };
    cambia();
    return [el('div', { class: 'barra-sim' },
      el('button', { type: 'button', onclick: () => azioni.apri(null) }, '← Simulatori'), el('span', {}, m.icona + ' ' + m.titolo)),
      testa,
      riquadro('Parametri', m.campi.map((campo) => controllo(campo, valori, cambia)),
        el('button', { type: 'button', onclick: () => { delete stato[id]; azioni.ridisegna(); } }, 'Ripristina dai miei dati'),
        m.impegno ? el('button', { type: 'button', onclick: () => azioni.aggiungiDebito(m.impegno(valori)) }, 'Aggiungi ai miei debiti') : null),
      corpo,
      el('p', { class: 'nota' }, m.nota + ' Simulazione indicativa, non è una consulenza finanziaria.')];
  }

  window.Simulatori = { pagina, azzera: () => Object.keys(stato).forEach((k) => delete stato[k]) };
})();
