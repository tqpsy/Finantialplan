// Mattoni dell'interfaccia condivisi: elementi, formati, riquadri e grafico.
(function () {
  // Solo nodi di testo: i contenuti dei backup importati non vengono mai interpretati come HTML.
  function crea(spazio, tag, attr, figli) {
    const nodo = spazio ? document.createElementNS(spazio, tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(attr)) {
      if (k.startsWith('on')) nodo.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) nodo.setAttribute(k, v);
    }
    nodo.append(...figli.flat().filter((x) => x != null && x !== false));
    return nodo;
  }
  const el = (tag, attr = {}, ...figli) => crea(null, tag, attr, figli);
  const svg = (tag, attr = {}, ...figli) => crea('http://www.w3.org/2000/svg', tag, attr, figli);

  const euro = (v, decimali = 0) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR',
    minimumFractionDigits: decimali, maximumFractionDigits: decimali, useGrouping: 'always' }).format(v);
  const numero = (v, d = 1) => v.toLocaleString('it-IT', { maximumFractionDigits: d });
  const percento = (v) => Math.round(v * 100) + '%';
  const compatto = (v) => Math.abs(v) >= 1e6 ? numero(v / 1e6) + ' Mln' : Math.abs(v) >= 1000 ? numero(v / 1000) + ' k' : numero(v, 0);

  const testoDurata = (mesi) => [[Math.floor(mesi / 12), 'anno', 'anni'], [mesi % 12, 'mese', 'mesi']]
    .filter(([q]) => q).map(([q, uno, tanti]) => `${q} ${q === 1 ? uno : tanti}`).join(' e ');

  const statistiche = (voci) => el('div', { class: 'stats' },
    voci.map(([t, v]) => el('div', {}, el('strong', {}, v), el('span', {}, t))));
  const eroe = (etichetta, valore, nota, voci) => el('div', { class: 'eroe' },
    el('span', { class: 'etichetta' }, etichetta), el('strong', { class: 'grande' }, valore),
    nota ? el('p', {}, nota) : null, voci ? statistiche(voci) : null);
  const riquadro = (titolo, ...figli) => el('section', {}, el('h2', {}, titolo), ...figli);
  const righe = (voci) => el('table', { class: 'bilancio' }, el('tbody', {},
    voci.map((v) => el('tr', {}, v.map((c) => el('td', {}, c))))));

  // Grafico a linee: serie = [{ nome, valori }], etichette = una per punto.
  function grafico(serie, etichette, descrizione) {
    const L = 340, A = 190, sx = 44, dx = 8, su = 8, giu = 22;
    const tutti = serie.flatMap((s) => s.valori);
    const passoGrezzo = (Math.max(...tutti, 1) - Math.min(...tutti, 0)) / 4;
    const base = Math.pow(10, Math.floor(Math.log10(passoGrezzo)));
    const passo = base * [1, 2, 2.5, 5, 10].find((m) => m * base >= passoGrezzo);
    const min = Math.floor(Math.min(...tutti, 0) / passo) * passo;
    const max = Math.ceil(Math.max(...tutti, 1) / passo) * passo;
    const n = etichette.length;
    const x = (i) => sx + (n > 1 ? (i / (n - 1)) * (L - sx - dx) : 0);
    const y = (v) => su + ((max - v) / (max - min)) * (A - su - giu);

    const griglia = [];
    for (let v = min; v <= max + passo / 2; v += passo) {
      griglia.push(svg('line', { class: 'griglia', x1: sx, x2: L - dx, y1: y(v), y2: y(v) }),
        svg('text', { x: sx - 5, y: y(v) + 3, 'text-anchor': 'end' }, compatto(v)));
    }
    const assex = [...new Set([0, Math.round((n - 1) / 2), n - 1])].map((i) => svg('text',
      { x: x(i), y: A - 6, 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }, etichette[i]));
    const linee = serie.map((s, k) => svg('path', { class: 'linea s' + (k + 1),
      d: s.valori.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('') }));
    const mirino = svg('line', { class: 'mirino', y1: su, y2: A - giu, x1: sx, x2: sx, visibility: 'hidden' });
    const lettura = el('p', { class: 'lettura', 'aria-live': 'polite' }, 'Tocca il grafico per leggere i valori.');
    const punta = (e) => {
      const r = tela.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * L;
      const i = Math.max(0, Math.min(n - 1, Math.round(((px - sx) / (L - sx - dx)) * (n - 1))));
      mirino.setAttribute('x1', x(i)); mirino.setAttribute('x2', x(i)); mirino.setAttribute('visibility', 'visible');
      lettura.textContent = `${etichette[i]} · ` + serie.map((s) => `${s.nome}: ${euro(s.valori[i])}`).join(' · ');
    };
    const tela = svg('svg', { viewBox: `0 0 ${L} ${A}`, role: 'img', 'aria-label': descrizione,
      onpointermove: punta, onpointerdown: punta }, griglia, assex, linee, mirino);

    return el('figure', {},
      serie.length > 1 ? el('div', { class: 'legenda' }, serie.map((s, k) => el('span', { class: 's' + (k + 1) }, s.nome))) : null,
      tela, lettura,
      el('details', {}, el('summary', {}, 'Mostra la tabella'), el('table', { class: 'bilancio' },
        el('thead', {}, el('tr', {}, el('th', {}, ''), serie.map((s) => el('th', {}, s.nome)))),
        el('tbody', {}, etichette.map((t, i) => el('tr', {}, el('td', {}, t), serie.map((s) => el('td', {}, euro(s.valori[i])))))))));
  }

  window.UI = { testoDurata, el, svg, euro, numero, percento, statistiche, eroe, riquadro, righe, grafico };
})();
