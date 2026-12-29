(function () {
  const { SEZIONI, IMPOSTAZIONI, datiVuoti, normalizza } = Modello;
  const CHIAVE = 'patrimonio.v1';
  const SCHEDE = [
    { id: 'home', nome: 'Home', icona: '◎' },
    { id: 'patrimonio', nome: 'Patrimonio', icona: '▤', sezioni: ['conti', 'investimenti', 'beni', 'debiti'] },
    { id: 'flussi', nome: 'Entrate e spese', icona: '⇅', sezioni: ['buste', 'bollette'] },
    { id: 'obiettivi', nome: 'Obiettivi', icona: '★', sezioni: ['obiettivi'] },
    { id: 'simula', nome: 'Simula', icona: '∿' },
    { id: 'impostazioni', nome: 'Impostazioni', icona: '⚙' },
  ];
  const { el, euro, numero, percento, eroe, riquadro, righe, grafico } = UI;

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
    if (campo.type === 'number') return campo.key === 'tasso' ? v + '%' : euro(v, 2);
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

  function sezione(id) {
    const { titolo, campi } = SEZIONI[id];
    const inModifica = modifica && modifica.sezione === id ? modifica.indice : null;
    const voce = inModifica === null ? {} : dati[id][inModifica];

    const righe = dati[id].map((v, i) => el('tr', {},
      campi.map((c) => el('td', { 'data-label': c.label }, mostra(c, v[c.key]))),
      id === 'debiti' ? el('td', { 'data-label': 'Fine prevista' }, durata(v)) : null,
      el('td', { class: 'azioni' },
        el('button', { type: 'button', onclick: () => { modifica = { sezione: id, indice: i }; disegna(); } }, 'Modifica'),
        el('button', { type: 'button', onclick: () => {
          if (!confirm('Eliminare questa voce?')) return;
          dati[id].splice(i, 1); modifica = null; aggiorna();
        } }, 'Elimina'))));

    return el('section', {},
      el('h2', {}, titolo),
      righe.length ? el('table', {},
        el('thead', {}, el('tr', {}, campi.map((c) => el('th', {}, c.label)),
          id === 'debiti' ? el('th', {}, 'Fine prevista') : null, el('th'))),
        el('tbody', {}, righe)) : el('p', { class: 'vuoto' }, 'Ancora nessuna voce.'),
      el('form', { onsubmit: (e) => {
        e.preventDefault();
        const nuova = leggi(e.target, campi);
        if (inModifica === null) dati[id].push(nuova); else dati[id][inModifica] = nuova;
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
    return [
      eroe('Patrimonio netto', euro(Calc.patrimonioNetto(dati)), null, [
        ['liquidità', euro(Calc.liquidita(dati))], ['investimenti', euro(Calc.totaleInvestimenti(dati))],
        ['immobili e beni', euro(Calc.totaleBeni(dati))], ['debiti', euro(Calc.totaleDebiti(dati))]]),
      el('button', { type: 'button', class: 'scorciatoia', onclick: () => vai('simula', 'fire') },
        el('span', { class: 'etichetta' }, '🔥 Indipendenza finanziaria'),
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
      storico.length ? riquadro('Andamento', storico.length > 1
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
    document.querySelector('nav').replaceChildren(...SCHEDE.map((v) =>
      el('button', { type: 'button', 'data-scheda': v.id, 'aria-current': v.id === scheda ? 'page' : false,
        onclick: () => vai(v.id) }, el('span', { 'aria-hidden': 'true' }, v.icona), v.nome)));
    const corrente = SCHEDE.find((v) => v.id === scheda);
    const contenuto = scheda === 'home' ? riepilogo()
      : scheda === 'impostazioni' ? impostazioni()
      : scheda === 'simula' ? Simulatori.pagina(simulatore, dati, {
        apri: (id) => vai('simula', id), ridisegna: disegna,
        aggiungiDebito: (debito) => {
          if (!confirm(`Aggiungere “${debito.nome}” (rata ${euro(debito.rata, 2)}) ai tuoi debiti?`)) return;
          dati.debiti.push(debito); salva(); vai('patrimonio');
        },
      })
      : corrente.sezioni.map(sezione);
    document.querySelector('main').replaceChildren(...contenuto.flat().filter(Boolean));
  }

  disegna();
  navigator.storage?.persist?.(); // chiede al telefono di non cancellare i dati per liberare spazio
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js');
  }
})();
