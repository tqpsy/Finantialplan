(function () {
  const { SEZIONI, IMPOSTAZIONI, datiVuoti, normalizza } = Modello;
  const CHIAVE = 'patrimonio.v1';
  const SCHEDE = [
    { id: 'home', nome: 'Home', icona: 'home' },
    { id: 'patrimonio', nome: 'Patrimonio', icona: 'patrimonio', sezioni: ['conti', 'investimenti', 'beni', 'debiti'] },
    { id: 'flussi', nome: 'Entrate e spese', icona: 'flussi', sezioni: ['buste', 'utenze', 'bollette'] },
    { id: 'obiettivi', nome: 'Obiettivi', icona: 'obiettivi', sezioni: ['obiettivi'] },
    { id: 'simula', nome: 'Simula', icona: 'simula' },
    { id: 'impostazioni', nome: 'Altro', icona: 'altro' },
  ];
  const STILI = {
    chiaro: { nome: 'Chiaro', testo: 'Pulito e arrotondato, come una banca digitale. Font Manrope.', colore: '#f3f4f8' },
    giornale: { nome: 'Giornale', testo: 'Carta color avorio e titoli eleganti. Font Fraunces e Source Sans.', colore: '#f7f2e8' },
    pop: { nome: 'Pop', testo: 'Deciso: bordi neri, ombre nette, giallo. Font Space Grotesk.', colore: '#fff4d6' },
    terminale: { nome: 'Terminale', testo: 'Nero e verde, come uno schermo da computer. Font JetBrains Mono.', colore: '#050805' },
    aurora: { nome: 'Aurora', testo: 'Scuro, sfumature di colore ed effetto vetro. Font Outfit.', colore: '#120f2b' },
    quaderno: { nome: 'Quaderno', testo: 'Fogli a quadretti e titoli scritti a mano. Font Caveat e Nunito.', colore: '#fffdf6' },
    scontrino: { nome: 'Scontrino', testo: 'Come uno scontrino di cassa: carta termica e righe tratteggiate. Font Courier Prime.', colore: '#fdfcf8' },
    svizzero: { nome: 'Svizzero', testo: 'Come un manifesto: bianco, nero, rosso e molto spazio. Font Archivo.', colore: '#ffffff' },
    mastro: { nome: 'Libro mastro', testo: 'Il registro del contabile: carta rigata e margine rosso. Font EB Garamond.', colore: '#eef3e4' },
  };
  // Icone disegnate a linee, griglia 24×24.
  const ICONE = {
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', patrimonio: 'M4 7h16v12H4zM4 7l2-3h12l2 3M15 13h2',
    flussi: 'M7 20V5M3 9l4-4 4 4M17 4v15M13 15l4 4 4-4', obiettivi: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8',
    occhio: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    occhioChiuso: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM4 4l16 16',
    simula: 'M4 19h16M5 15l5-6 4 3 6-7', altro: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
  };
  const icona = (id) => UI.svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'icona-nav' }, UI.svg('path', { d: ICONE[id] }));
  const stileCorrente = () => (STILI[dati.impostazioni.tema] ? dati.impostazioni.tema : 'chiaro');
  function applicaStile(id) {
    dati.impostazioni.tema = id;
    salva(); disegna();
  }
  const { el, euro, numero, percento, testoDurata, eroe, riquadro, righe, grafico } = UI;

  let dati = carica();
  let scheda = 'home';
  let simulatore = null;
  let modifica = null; // { sezione, indice }

  function carica() {
    const testo = localStorage.getItem(CHIAVE);
    if (!testo) return datiVuoti();
    try {
      return normalizza(JSON.parse(testo));
    } catch (e) {
      localStorage.setItem(CHIAVE + '.illeggibile', testo); // non perdere nulla
      alert('I dati salvati non sono leggibili: ne ho conservata una copia.');
      return datiVuoti();
    }
  }
  const salva = () => { localStorage.setItem(CHIAVE, JSON.stringify(dati)); Simulatori.azzera(); };
  const aggiorna = () => { salva(); disegna(); };

  const meseCorrente = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  };
  const mostra = (campo, v) => {
    if (v === '' || v == null) return '—';
    if (campo.type === 'select') return campo.options[v] ?? v;
    if (campo.type === 'number') return ['tasso', 'rendimento'].includes(campo.key) ? v + '%' : euro(v, 2);
    return String(v);
  };

  function input(campo, valore) {
    const attr = { name: campo.key, required: campo.required };
    if (campo.type === 'select') {
      return el('select', attr, Object.entries(campo.options).map(([k, t]) =>
        el('option', { value: k, selected: String(valore) === k }, t)));
    }
    return el('input', { ...attr, type: campo.type, value: valore ?? '', step: campo.type === 'number' ? '0.01' : false });
  }

  function leggi(form, campi) {
    const voce = {};
    for (const c of campi) {
      const v = form.elements[c.key].value.trim();
      voce[c.key] = c.type === 'number' && v !== '' ? Number(v) : v;
    }
    return voce;
  }

  // Capitale alla scadenza; senza scadenza, a 10 anni.
  function proiezione(v) {
    if (v.rendimento === '' || v.rendimento == null) return 'Indica il rendimento';
    const residui = Calc.mesiResidui(v.scadenza, meseCorrente());
    if (residui === 0) return 'Scadenza raggiunta';
    const mesi = residui ?? 120;
    const capitale = Sim.capitaleDopo(Number(v.valore) || 0, Number(v.mensile) || 0, mesi, Number(v.rendimento));
    return `≈ ${euro(capitale)} tra ${testoDurata(mesi)}`;
  }

  // Colonne calcolate, in coda ai campi inseriti.
  const EXTRA = {
    utenze: [['Totale', (v) => euro((Number(v.luce) || 0) + (Number(v.gas) || 0), 2)]],
    debiti: [['Fine prevista', durata]],
    investimenti: [
      ['Guadagno finora', (v) => (v.versato === '' || v.versato == null ? '—' : euro((Number(v.valore) || 0) - v.versato, 2))],
      ['Proiezione', proiezione],
    ],
  };

  function sezione(id) {
    const { titolo, campi, nota } = SEZIONI[id];
    const inModifica = modifica && modifica.sezione === id ? modifica.indice : null;
    const voce = inModifica === null ? {} : dati[id][inModifica];

    const righe = dati[id].map((v, i) => el('tr', {},
      campi.map((c) => el('td', { 'data-label': c.label }, mostra(c, v[c.key]))),
      (EXTRA[id] || []).map(([titolo, calcola]) => el('td', { 'data-label': titolo }, calcola(v))),
      el('td', { class: 'azioni' },
        el('button', { type: 'button', onclick: () => { modifica = { sezione: id, indice: i }; disegna(); } }, 'Modifica'),
        el('button', { type: 'button', onclick: () => {
          if (!confirm('Eliminare questa voce?')) return;
          dati[id].splice(i, 1); modifica = null; aggiorna();
        } }, 'Elimina'))));

    return el('section', {},
      el('h2', {}, titolo),
      nota ? el('p', {}, nota) : null,
      id === 'utenze' && dati.utenze.length ? UI.statistiche(['luce', 'gas']
        .map((t) => ['media ' + t + ' al mese', euro(Calc.mediaUtenza(dati, t), 2)])) : null,
      righe.length ? el('table', {},
        el('thead', {}, el('tr', {}, campi.map((c) => el('th', {}, c.label)),
          (EXTRA[id] || []).map(([titolo]) => el('th', {}, titolo)), el('th'))),
        el('tbody', {}, righe)) : el('p', { class: 'vuoto' }, 'Ancora nessuna voce.'),
      el('form', { onsubmit: (e) => {
        e.preventDefault();
        const nuova = leggi(e.target, campi);
        if (id === 'utenze') {
          if (nuova.luce === '' && nuova.gas === '') return alert('Inserisci l’importo di luce o gas.');
          const altre = dati.utenze.filter((_, i) => i !== inModifica);
          dati.utenze = Calc.inserisciUtenza(altre, nuova);
        } else if (inModifica === null) dati[id].push(nuova); else dati[id][inModifica] = nuova;
        modifica = null; aggiorna();
      } },
        campi.map((c) => el('label', {}, c.label, input(c, voce[c.key]))),
        el('button', { type: 'submit' }, inModifica === null ? 'Aggiungi' : 'Salva'),
        inModifica === null ? null : el('button', { type: 'button', onclick: () => { modifica = null; disegna(); } }, 'Annulla')));
  }

  function durata(debito) {
    const p = Calc.pianoDebito(debito);
    if (!p) return 'La rata non copre gli interessi';
    const anni = Math.floor(p.mesi / 12);
    return `${anni} anni e ${p.mesi % 12} mesi, interessi ≈ ${euro(p.interessi)}`;
  }

  const barra = (p) => el('progress', { max: 1, value: p });
  const vai = (id, sim = null) => { scheda = id; simulatore = sim; modifica = null; disegna(); scrollTo(0, 0); };

  function riepilogo() {
    const f = Calc.flussoMensile(dati);
    const ris = Calc.riserva(dati);
    const fi = Calc.indipendenza(dati);
    const derivate = Calc.speseDaSaldi(dati);
    const punteggio = Sim.salute({ entrate: f.entrate, libero: f.libero, versamenti: f.versamenti, rate: f.rate,
      mesiCoperti: ris.mesiCoperti ?? 0, mesiObiettivo: Number(dati.impostazioni.mesiEmergenza) || 6,
      progressoFire: fi ? fi.progresso : 0 });
    const storico = [...dati.storico].sort((a, b) => a.mese.localeCompare(b.mese));
    const nascosto = dati.impostazioni.sfoca === true;
    const totale = eroe('Patrimonio netto', euro(Calc.patrimonioNetto(dati)), null, [
        ['liquidità', euro(Calc.liquidita(dati))], ['investimenti', euro(Calc.totaleInvestimenti(dati))],
        ['immobili e beni', euro(Calc.totaleBeni(dati))], ['debiti', euro(Calc.totaleDebiti(dati))]]);
    // sfocate anche le singole voci: sommandole si ricava il totale
    if (nascosto) totale.querySelectorAll('.grande, .stats strong').forEach((n) => {
      n.classList.add('sfocato'); n.setAttribute('aria-hidden', 'true');
    });
    totale.prepend(el('button', { type: 'button', id: 'sfoca', 'aria-pressed': String(nascosto),
      'aria-label': nascosto ? 'Mostra il patrimonio' : 'Sfoca il patrimonio',
      onclick: () => { dati.impostazioni.sfoca = !nascosto; aggiorna(); } }, icona(nascosto ? 'occhioChiuso' : 'occhio')));
    return [
      totale,
      el('button', { type: 'button', class: 'scorciatoia', onclick: () => vai('simula', 'fire') },
        el('span', { class: 'etichetta' }, el('span', { class: 'emoji' }, '🔥 '), 'Indipendenza finanziaria'),
        el('strong', {}, !fi ? 'Inserisci le spese di vita' : fi.anni === null ? 'oltre 100 anni' : `tra ${numero(fi.anni)} anni`),
        el('span', {}, fi ? `Capitale ${euro(fi.capitale)} su ${euro(fi.target)} · simula →` : 'Apri il simulatore →'),
        fi ? barra(fi.progresso) : null),
      punteggio ? riquadro('Salute finanziaria',
        el('p', { class: 'punteggio' }, el('strong', {}, String(punteggio.totale)), ' / 100'),
        punteggio.voci.map((v) => el('div', { class: 'voce' }, el('span', {}, v.nome), el('span', {}, `${v.punti}/25`),
          el('progress', { max: 25, value: v.punti })))) : null,
      riquadro('Bilancio di un mese medio',
        righe([['Entrate', f.entrate], ['Rate', -f.rate], ['Bollette', -f.bollette], ['Spese di vita', -f.vita],
          ['Versamenti a investimenti', -f.versamenti], ['Rimane libero', f.libero]].map(([t, v]) => [t, euro(v)])),
        derivate === null ? null : el('p', {}, `Spese di vita ricavate dagli ultimi due saldi: ${euro(derivate)} al mese.`),
        el('button', { type: 'button', onclick: () => {
          const mese = meseCorrente();
          dati.storico = dati.storico.filter((s) => s.mese !== mese);
          dati.storico.push({ mese, liquidita: Calc.liquidita(dati), patrimonio: Calc.patrimonioNetto(dati) });
          aggiorna();
        } }, 'Fotografa i saldi di questo mese')),
      storico.length && !nascosto ? riquadro('Andamento', storico.length > 1
        ? grafico([{ nome: 'Patrimonio', valori: storico.map((s) => Number(s.patrimonio) || 0) },
          { nome: 'Liquidità', valori: storico.map((s) => Number(s.liquidita) || 0) }], storico.map((s) => String(s.mese)), 'Patrimonio e liquidità mese per mese')
        : el('p', {}, `Prima fotografia: ${storico[0].mese}. Il grafico compare dal secondo mese.`)) : null,
      riquadro('Obiettivi',
        el('h3', {}, 'Riserva di emergenza'),
        ris.mesiCoperti === null ? el('p', {}, 'Inserisci spese, bollette o rate per calcolarla.')
          : el('p', {}, `La liquidità copre ${numero(ris.mesiCoperti)} mesi. Traguardo: ${euro(ris.target)}.`),
        dati.obiettivi.map((o) => {
          const r = Calc.obiettivo(o, meseCorrente());
          return el('div', {}, el('h3', {}, o.nome), barra(r.progresso),
            el('p', {}, `${percento(r.progresso)}, mancano ${euro(r.manca)}` +
              (r.alMese === null ? '' : `, servono ${euro(r.alMese)} al mese`)));
        })),
    ];
  }

  function impostazioni() {
    return [
      riquadro('Aspetto', el('div', { class: 'stili' }, Object.entries(STILI).map(([id, s]) =>
        el('button', { type: 'button', 'data-stile': id, 'aria-pressed': String(id === stileCorrente()), onclick: () => applicaStile(id) },
          el('strong', {}, s.nome), el('span', {}, s.testo))))),
      el('section', {}, el('h2', {}, 'Ipotesi'),
        el('form', { onsubmit: (e) => {
          e.preventDefault();
          Object.assign(dati.impostazioni, leggi(e.target, IMPOSTAZIONI));
          aggiorna();
        } }, IMPOSTAZIONI.map((c) => el('label', {}, c.label, input(c, dati.impostazioni[c.key]))),
          el('button', { type: 'submit' }, 'Salva'))),
      el('section', {}, el('h2', {}, 'Backup'),
        el('p', {}, 'I dati restano solo in questo browser: esporta un backup ogni tanto. Il file non è cifrato.'),
        el('button', { type: 'button', onclick: () => {
          const url = URL.createObjectURL(new Blob([JSON.stringify(dati, null, 2)], { type: 'application/json' }));
          el('a', { href: url, download: `patrimonio-${meseCorrente()}.json` }).click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } }, 'Esporta backup'),
        el('label', {}, 'Importa backup', el('input', { type: 'file', accept: '.json', onchange: async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          try {
            const nuovi = normalizza(JSON.parse(await file.text()));
            if (!confirm('Sostituire tutti i dati attuali con il backup?')) return;
            dati = nuovi; aggiorna();
          } catch (err) { alert('Importazione fallita: ' + err.message); }
        } }))),
    ];
  }

  function disegna() {
    document.documentElement.dataset.tema = stileCorrente();
    document.querySelector('meta[name=theme-color]').setAttribute('content', STILI[stileCorrente()].colore);
    document.querySelector('nav').replaceChildren(...SCHEDE.map((v) =>
      el('button', { type: 'button', 'data-scheda': v.id, 'aria-current': v.id === scheda ? 'page' : false,
        onclick: () => vai(v.id) }, icona(v.icona), v.nome)));
    const corrente = SCHEDE.find((v) => v.id === scheda);
    const contenuto = scheda === 'home' ? riepilogo()
      : scheda === 'impostazioni' ? impostazioni()
      : scheda === 'simula' ? Simulatori.pagina(simulatore, dati, {
        apri: (id) => vai('simula', id), ridisegna: disegna,
        memorizza: (id, valori) => { // senza azzerare i cursori degli altri simulatori
          if (valori) dati.impostazioni[id] = valori; else delete dati.impostazioni[id];
          localStorage.setItem(CHIAVE, JSON.stringify(dati));
        },
        aggiungiDebito: (debito) => {
          if (!confirm(`Aggiungere “${debito.nome}” (rata ${euro(debito.rata, 2)}) ai tuoi debiti?`)) return;
          dati.debiti.push(debito); salva(); vai('patrimonio');
        },
      })
      : corrente.sezioni.map(sezione);
    document.querySelector('main').replaceChildren(...contenuto.flat().filter(Boolean));
  }

  document.querySelector('#cambia-stile').addEventListener('click', () => {
    const id = Object.keys(STILI);
    applicaStile(id[(id.indexOf(stileCorrente()) + 1) % id.length]);
  });
  disegna();
  navigator.storage?.persist?.(); // chiede al telefono di non cancellare i dati per liberare spazio
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js');
  }
})();
