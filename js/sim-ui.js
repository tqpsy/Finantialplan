// Pagine dei simulatori. Ognuno parte dai dati dell'utente; i cursori non modificano l'archivio.
(function () {
  const { testoDurata, el, euro, numero, percento, statistiche, eroe, riquadro, righe, grafico } = UI;

  // Cursore + casella per scrivere il valore esatto.
  const c = (key, label, min, max, step, unita = '') => ({ key, label, min, max, step, unita });
  const s = (key, label, opzioni, ridisegna = false) => ({ key, label, opzioni, ridisegna });
  const variabile = (v) => v.regime === 'variabile';

  // Mesi fino alla scadenza più lontana tra le voci; null se nessuna.
  function mesiAllaFine(voci) {
    const oggi = new Date(), mese = oggi.getFullYear() + '-' + String(oggi.getMonth() + 1).padStart(2, '0');
    return Math.max(0, ...voci.map((v) => Calc.mesiResidui(v.scadenza, mese) || 0)) || null;
  }
  const etichetteMesi = (punti) => punti.map(({ mese }) => (!mese ? '0' : mese < 12 ? mese + ' m.'
    : Math.floor(mese / 12) + ' a.' + (mese % 12 ? ` ${mese % 12} m.` : '')));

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
        c('durata', 'Durata in mesi', 1, 480, 1, 'mesi'), c('rendimento', 'Rendimento annuo atteso', 0, 12, 0.1, '%'),
        c('inflazione', 'Inflazione annua', 0, 6, 0.1, '%')],
      iniziali(d) {
        const pac = d.investimenti.filter((i) => i.tipo === 'pac');
        return { iniziale: pac.reduce((t, i) => t + (Number(i.valore) || 0), 0),
          mensile: pac.reduce((t, i) => t + (Number(i.mensile) || 0), 0) || 200, durata: Math.min(480, mesiAllaFine(pac) ?? 240),
          rendimento: Calc.rendimentoMedio(pac) ?? 6, inflazione: 2 };
      },
      esito(v) {
        const scenario = (delta) => Sim.accumuloMesi(v.iniziale, v.mensile, v.durata, v.rendimento + delta);
        const base = scenario(0), fine = base.at(-1);
        const subito = Sim.capitaleDopo(fine.versato, 0, v.durata, v.rendimento);
        return [eroe('Capitale finale', euro(fine.capitale), `dopo ${testoDurata(v.durata)}, versando ${euro(fine.versato)}`,
          [['prudente (−2 punti)', euro(scenario(-2).at(-1).capitale)], ['ottimista (+2 punti)', euro(scenario(2).at(-1).capitale)],
            ['in euro di oggi', euro(fine.capitale / Math.pow(1 + v.inflazione / 100, v.durata / 12))]]),
        riquadro('Crescita nel tempo', grafico([
          { nome: 'Capitale', valori: base.map((p) => p.capitale) },
          { nome: 'Versato', valori: base.map((p) => p.versato) }], etichetteMesi(base), 'Capitale e versamenti nel tempo')),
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
          durata: Math.min(45, Math.max(1, Math.round((mesiAllaFine(fondi) ?? 360) / 12))), rendimento: Calc.rendimentoMedio(fondi) ?? 4, inflazione: 2, aliquota: 33 };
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
      icona: '🏠', titolo: 'Mutuo', testo: 'Tasso fisso o variabile, rata, interessi e rischio rialzo.',
      campi: [s('regime', 'Tipo di tasso', { fisso: 'Fisso', variabile: 'Variabile' }, true),
        c('importo', 'Importo', 10000, 600000, 1000, '€'), c('durata', 'Durata', 1, 30, 1, 'anni'),
        c('tasso', 'Tasso annuo di partenza (indice + spread)', 0, 10, 0.05, '%'),
        { ...c('variazione', 'Scenario: di quanto cambia il tasso (negativo = scende)', -3, 6, 0.25, 'punti'), se: variabile },
        { ...c('anniVariazione', 'In quanti anni avviene il cambio', 1, 15, 1, 'anni'), se: variabile },
        { ...c('tetto', 'Tetto massimo (CAP), 0 = nessuno', 0, 12, 0.1, '%'), se: variabile },
        { ...c('tassoFisso', 'Tasso fisso con cui confrontare', 0, 10, 0.05, '%'), se: variabile },
        s('tipo', 'Tipo di piano', { francese: 'Francese', italiano: 'Italiano (quota capitale costante)' })],
      iniziali(d) {
        const m = d.debiti.find((x) => x.tipo === 'mutuo'), p = m && Calc.pianoDebito(m);
        const tasso = m ? Number(m.tasso) || 0 : 3.5;
        return { regime: 'fisso', importo: m ? m.residuo : 150000, durata: p ? Math.max(1, Math.round(p.mesi / 12)) : 20,
          tasso, variazione: 1, anniVariazione: 3, tetto: 0, tassoFisso: arrotonda(tasso + 0.5), tipo: 'francese' };
      },
      esito(v, dati) {
        const mesi = v.durata * 12, entrate = Calc.redditoMensile(dati);
        const piano = (tasso) => Sim.ammortamento(v.importo, mesi, tasso, v.tipo);
        const a = variabile(v) ? piano(Sim.scenarioTasso({ tasso: v.tasso, variazione: v.variazione, anni: v.anniVariazione, tetto: v.tetto })) : piano(v.tasso);
        const punti = a.punti.map((p) => ({ ...p, anno: arrotonda(p.mese / 12) }));
        const andamento = riquadro('Debito nel tempo', grafico([
          { nome: 'Debito residuo', valori: punti.map((p) => p.residuo) },
          { nome: 'Interessi pagati', valori: punti.map((p) => p.interessi) }], anni(punti), 'Debito residuo e interessi nel tempo'));
        const suReddito = (rata) => (entrate ? percento(rata / entrate) : '—');
        if (!variabile(v)) {
          return [eroe(v.tipo === 'italiano' ? 'Prima rata mensile' : 'Rata mensile', euro(a.primaRata, 2),
            v.tipo === 'italiano' ? `ultima rata ${euro(a.ultimaRata, 2)}` : `per ${v.durata} anni`,
            [['totale pagato', euro(a.totale)], ['interessi', euro(a.interessi)], ['rata sul tuo reddito', suReddito(a.primaRata)]]),
          andamento];
        }
        const fisso = piano(v.tassoFisso), diff = fisso.interessi - a.interessi;
        return [eroe('Rata di partenza', euro(a.primaRata, 2), `nello scenario arriva al massimo a ${euro(a.rataMax, 2)}`,
          [['interessi', euro(a.interessi)], ['totale pagato', euro(a.totale)], ['rata massima sul reddito', suReddito(a.rataMax)]]),
        riquadro('La tua rata nel tempo', grafico([
          { nome: 'Variabile', valori: punti.map((p) => p.rata) },
          { nome: 'Fisso', valori: punti.map((p) => fisso.punti.find((q) => q.mese === p.mese).rata) }], anni(punti), 'Rata variabile e fissa nel tempo')),
        riquadro('Fisso o variabile?', el('p', {}, diff >= 0
          ? `In questo scenario il variabile costa ${euro(diff)} in meno di interessi.`
          : `In questo scenario il fisso costa ${euro(-diff)} in meno di interessi.`),
          righe([['Fisso', euro(fisso.primaRata, 2) + ' al mese', 'interessi ' + euro(fisso.interessi)]])),
        riquadro('Se il tasso salisse subito', righe([0, 1, 2, 3].map((x) => {
          const t = v.tetto > 0 ? Math.min(v.tasso + x, v.tetto) : v.tasso + x, y = piano(t);
          return [x ? `+${x} ${x === 1 ? 'punto' : 'punti'}` : 'Oggi', euro(y.primaRata, 2) + ' al mese', suReddito(y.primaRata) + ' del reddito'];
        }))),
        andamento];
      },
      impegno: (v) => ({ tipo: 'mutuo', nome: v.regime === 'variabile' ? 'Mutuo variabile simulato' : 'Mutuo simulato',
        residuo: v.importo, tasso: v.tasso, rata: arrotonda(Sim.ammortamento(v.importo, v.durata * 12, v.tasso, v.tipo).primaRata) }),
      nota: 'Lo scenario variabile è un’ipotesi scelta da te, non una previsione dei tassi. Spese di perizia, istruttoria e assicurazione escluse.',
    },
    inps: {
      icona: '🏛️', titolo: 'Pensione INPS', testo: 'Stima della pensione pubblica con il metodo contributivo.', memorizza: true,
      campi: [c('eta', 'La tua età', 18, 70, 1, 'anni'), c('etaPensione', 'Età di uscita', 57, 71, 1, 'anni'),
        c('anniContributi', 'Anni di contributi già versati', 0, 45, 1, 'anni'),
        c('montante', 'Montante contributivo di oggi (estratto conto INPS)', 0, 600000, 1000, '€'),
        c('ral', 'Retribuzione lorda annua', 0, 120000, 500, '€'),
        c('crescita', 'Crescita dello stipendio oltre l’inflazione', 0, 4, 0.1, '%'),
        c('rivalutazione', 'Rivalutazione del montante oltre l’inflazione (PIL)', 0, 3, 0.1, '%'),
        s('aliquota', 'Posizione', { 33: 'Lavoratore dipendente (33%)', 24: 'Artigiano o commerciante (circa 24%)' }),
        c('tasse', 'Tasse sulla pensione (stima tua)', 0, 43, 1, '%')],
      iniziali(d) {
        // la media mensile è netta: la retribuzione lorda è solo un punto di partenza da correggere
        const netto = Calc.redditoMensile(d);
        return { eta: 35, etaPensione: 67, anniContributi: 10, montante: 80000,
          ral: netto ? Math.round((netto * 12 * 1.4) / 500) * 500 : 30000,
          crescita: 0.5, rivalutazione: 0.7, aliquota: 33, tasse: 23 };
      },
      esito(v, dati) {
        const r = Sim.inps({ ...v, aliquota: Number(v.aliquota) });
        const netta = (r.annua * (1 - v.tasse / 100)) / 12;
        const scenario = (rivalutazione) => Sim.inps({ ...v, aliquota: Number(v.aliquota), rivalutazione }).mensile;
        return [eroe('Pensione lorda al mese', euro(r.mensile), `13 mensilità, in euro di oggi · uscita a ${v.etaPensione} anni`,
          [['netta indicativa (media su 12 mesi)', euro(netta)], ['rispetto all’ultimo stipendio', percento(r.sostituzione)],
            ['montante finale', euro(r.montante)], ['coefficiente', numero(r.coefficiente, 3) + '%']]),
        dati.impostazioni.inps ? null : el('section', { class: 'avviso' }, el('h2', {}, 'Valori di esempio'),
          el('p', {}, 'Età, anni di contributi, montante e retribuzione non sono i tuoi: inseriscili qui sotto. L’app li ricorderà.')),
        r.anniContributi < 20 ? el('section', { class: 'avviso' }, el('h2', {}, 'Attenzione'),
          el('p', {}, `Con ${r.anniContributi} anni di contributi non si raggiungono i 20 richiesti per la pensione di vecchiaia.`)) : null,
        riquadro('Scenari di rivalutazione', righe([['Prudente (0%)', euro(scenario(0)) + ' al mese'],
          ['Il tuo', euro(r.mensile) + ' al mese'], ['Ottimista (1,5%)', euro(scenario(1.5)) + ' al mese']])),
        riquadro('Montante nel tempo', grafico([
          { nome: 'Montante', valori: r.punti.map((p) => p.montante) },
          { nome: 'Contributi', valori: r.punti.map((p) => p.versato) }], anni(r.punti), 'Montante contributivo nel tempo'))].filter(Boolean);
      },
      usaNelFire: (v) => ({ pensione: Math.round((Sim.inps({ ...v, aliquota: Number(v.aliquota) }).annua * (1 - v.tasse / 100)) / 12),
        eta: v.eta, etaPensione: v.etaPensione }),
      nota: 'Vale per chi ha contributi dal 1996 (contributivo puro): con anni precedenti la stima non è adatta. Coefficienti 2027–2028; quelli futuri saranno probabilmente più bassi. L’età richiesta sale: 67 anni e 1 mese nel 2027, 67 anni e 3 mesi nel 2028. Controlla i valori su “La mia pensione futura” del sito INPS.',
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
        onchange: (e) => { valori[campo.key] = e.target.value; cambia(campo.ridisegna); } },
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
    // i valori da memorizzare (dati personali scritti a mano) restano nell'archivio
    const salvati = m.memorizza ? dati.impostazioni[id] : null;
    const valori = stato[id] || (stato[id] = { ...m.iniziali(dati), ...salvati });
    const testa = el('div'), corpo = el('div');
    const mostra = () => {
      const [primo, ...resto] = m.esito(valori, dati);
      testa.replaceChildren(primo); corpo.replaceChildren(...resto);
    };
    const cambia = (ridisegna) => {
      if (m.memorizza) azioni.memorizza(id, { ...valori });
      if (ridisegna) azioni.ridisegna(); else mostra();
    };
    mostra();
    return [el('div', { class: 'barra-sim' },
      el('button', { type: 'button', onclick: () => azioni.apri(null) }, '← Simulatori'), el('span', {}, el('span', { class: 'emoji' }, m.icona + ' '), m.titolo)),
      testa,
      riquadro('Parametri', m.campi.filter((campo) => !campo.se || campo.se(valori)).map((campo) => controllo(campo, valori, cambia)),
        el('button', { type: 'button', onclick: () => { delete stato[id]; if (m.memorizza) azioni.memorizza(id); azioni.ridisegna(); } }, 'Ripristina dai miei dati'),
        m.usaNelFire ? el('button', { type: 'button', onclick: () => {
          stato.fire = { ...(stato.fire || SIMULATORI.fire.iniziali(dati)), ...m.usaNelFire(valori) };
          azioni.apri('fire');
        } }, 'Usa nell’indipendenza finanziaria') : null,
        m.impegno ? el('button', { type: 'button', onclick: () => azioni.aggiungiDebito(m.impegno(valori)) }, 'Aggiungi ai miei debiti') : null),
      corpo,
      el('p', { class: 'nota' }, m.nota + ' Simulazione indicativa, non è una consulenza finanziaria.')];
  }

  window.Simulatori = { pagina, azzera: () => Object.keys(stato).forEach((k) => delete stato[k]) };
})();
