(function () {
  const { SEZIONI, IMPOSTAZIONI, datiVuoti, normalizza } = Modello;
  const CHIAVE = 'patrimonio.v1';
  const SCHEDE = {
    Riepilogo: [], Patrimonio: ['conti', 'investimenti', 'beni'], Debiti: ['debiti'],
    'Entrate e spese': ['buste', 'bollette'], Obiettivi: ['obiettivi'], 'Dati e ipotesi': [],
  };

  let dati = carica();
  let scheda = 'Riepilogo';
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
  const salva = () => localStorage.setItem(CHIAVE, JSON.stringify(dati));
  const aggiorna = () => { salva(); disegna(); };

  // Solo nodi di testo: i contenuti dei backup importati non vengono mai interpretati come HTML.
  function el(tag, attr = {}, ...figli) {
    const nodo = document.createElement(tag);
    for (const [k, v] of Object.entries(attr)) {
      if (k.startsWith('on')) nodo.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) nodo.setAttribute(k, v);
    }
    nodo.append(...figli.flat().filter((x) => x != null && x !== false));
    return nodo;
  }

  const euro = (v) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(v);
  const percento = (v) => Math.round(v * 100) + '%';
  const meseCorrente = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  };
  const mostra = (campo, v) => {
    if (v === '' || v == null) return '—';
    if (campo.type === 'select') return campo.options[v] ?? v;
    if (campo.type === 'number') return campo.key === 'tasso' ? v + '%' : euro(v);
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

  const scheda_ = (titolo, valore, nota) => el('div', { class: 'card' },
    el('span', {}, titolo), el('strong', {}, valore), nota ? el('small', {}, nota) : null);
  const barra = (p) => el('progress', { max: 1, value: p });

  function riepilogo() {
    const f = Calc.flussoMensile(dati);
    const ris = Calc.riserva(dati);
    const fi = Calc.indipendenza(dati);
    const derivate = Calc.speseDaSaldi(dati);
    return [
      el('div', { class: 'cards' },
        scheda_('Patrimonio netto', euro(Calc.patrimonioNetto(dati))),
        scheda_('Liquidità (conti e contanti)', euro(Calc.liquidita(dati))),
        scheda_('Investimenti e fondi', euro(Calc.totaleInvestimenti(dati))),
        scheda_('Immobili, beni, crediti', euro(Calc.totaleBeni(dati))),
        scheda_('Debiti residui', euro(Calc.totaleDebiti(dati)))),
      el('section', {}, el('h2', {}, 'Bilancio di un mese medio'),
        el('table', { class: 'bilancio' }, el('tbody', {},
          [['Entrate', f.entrate], ['Rate', -f.rate], ['Bollette', -f.bollette], ['Spese di vita', -f.vita],
            ['Versamenti a investimenti', -f.versamenti], ['Rimane libero', f.libero]]
            .map(([t, v]) => el('tr', {}, el('td', {}, t), el('td', {}, euro(v)))))),
        derivate === null ? null : el('p', {}, `Spese di vita ricavate dagli ultimi due saldi: ${euro(derivate)} al mese.`),
        el('button', { type: 'button', onclick: () => {
          const mese = meseCorrente();
          dati.storico = dati.storico.filter((s) => s.mese !== mese);
          dati.storico.push({ mese, liquidita: Calc.liquidita(dati), patrimonio: Calc.patrimonioNetto(dati) });
          aggiorna();
        } }, 'Fotografa i saldi di questo mese')),
      dati.storico.length ? el('section', {}, el('h2', {}, 'Storico'),
        el('table', { class: 'bilancio' }, el('tbody', {},
          [...dati.storico].sort((a, b) => b.mese.localeCompare(a.mese)).map((s) => el('tr', {},
            el('td', {}, s.mese), el('td', {}, 'liquidità ' + euro(s.liquidita)), el('td', {}, 'patrimonio ' + euro(s.patrimonio))))))) : null,
      el('section', {}, el('h2', {}, 'Strategia e obiettivi'),
        el('h3', {}, 'Riserva di emergenza'),
        ris.mesiCoperti === null ? el('p', {}, 'Inserisci spese, bollette o rate per calcolarla.')
          : el('p', {}, `La liquidità copre ${ris.mesiCoperti.toLocaleString('it-IT', { maximumFractionDigits: 1 })} mesi. Traguardo: ${euro(ris.target)}.`),
        dati.obiettivi.map((o) => {
          const r = Calc.obiettivo(o, meseCorrente());
          return el('div', {}, el('h3', {}, o.nome), barra(r.progresso),
            el('p', {}, `${percento(r.progresso)}, mancano ${euro(r.manca)}` +
              (r.alMese === null ? '' : `, servono ${euro(r.alMese)} al mese`)));
        }),
        el('h3', {}, 'Indipendenza finanziaria'),
        fi === null ? el('p', {}, 'Inserisci le spese di vita per calcolarla.') : el('div', {}, barra(fi.progresso),
          el('p', {}, `Capitale ${euro(fi.capitale)} su ${euro(fi.target)} (${percento(fi.progresso)}).`),
          el('p', {}, fi.anni === null ? 'Con il risparmio attuale non si raggiunge entro 100 anni.'
            : `Investendo ${euro(fi.mensile)} al mese: circa ${fi.anni.toLocaleString('it-IT', { maximumFractionDigits: 1 })} anni.`),
          el('small', {}, 'Stima indicativa basata sulle tue ipotesi, non è una consulenza finanziaria.'))),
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
    document.querySelector('nav').replaceChildren(...Object.keys(SCHEDE).map((s) =>
      el('button', { type: 'button', 'aria-current': s === scheda ? 'page' : false,
        onclick: () => { scheda = s; modifica = null; disegna(); } }, s)));
    const contenuto = scheda === 'Riepilogo' ? riepilogo()
      : scheda === 'Dati e ipotesi' ? impostazioni()
      : SCHEDE[scheda].map(sezione);
    document.querySelector('main').replaceChildren(...contenuto.flat().filter(Boolean));
  }

  disegna();
  navigator.storage?.persist?.(); // chiede al telefono di non cancellare i dati per liberare spazio
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js');
  }
})();
