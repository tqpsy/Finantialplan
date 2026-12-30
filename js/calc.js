// Calcoli puri: nessun accesso a DOM o memoria, così sono testabili.
(function (root) {
  const n = (v) => Number(v) || 0;
  const somma = (lista, fn) => lista.reduce((tot, v) => tot + n(fn(v)), 0);

  const liquidita = (d) => somma(d.conti, (c) => c.saldo);
  const totaleInvestimenti = (d) => somma(d.investimenti, (i) => i.valore);
  const totaleBeni = (d) => somma(d.beni, (b) => b.valore);
  const totaleDebiti = (d) => somma(d.debiti, (x) => x.residuo);
  const patrimonioNetto = (d) => liquidita(d) + totaleInvestimenti(d) + totaleBeni(d) - totaleDebiti(d);

  const rateMensili = (d) => somma(d.debiti.filter((x) => n(x.residuo) > 0), (x) => x.rata);
  // Media degli ultimi 12 importi inseriti per 'luce' o 'gas'; i mesi lasciati vuoti non contano.
  function mediaUtenza(d, tipo) {
    const voci = d.utenze.filter((u) => u[tipo] !== '' && u[tipo] != null)
      .sort((a, b) => a.mese.localeCompare(b.mese)).slice(-12);
    return voci.length ? somma(voci, (u) => u[tipo]) / voci.length : 0;
  }

  // Unisce la voce a quella dello stesso mese (i campi vuoti non cancellano) e ordina per mese.
  function inserisciUtenza(lista, voce) {
    const stessa = lista.find((u) => u.mese === voce.mese);
    const piene = Object.fromEntries(Object.entries(voce).filter(([, v]) => v !== ''));
    return [...lista.filter((u) => u !== stessa), { ...(stessa || voce), ...piene }]
      .sort((a, b) => a.mese.localeCompare(b.mese));
  }

  const bolletteMensili = (d) => somma(d.bollette, (b) => n(b.importo) / (n(b.ogni) || 1))
    + mediaUtenza(d, 'luce') + mediaUtenza(d, 'gas');
  const versamentiMensili = (d) => somma(d.investimenti, (i) => i.mensile);

  // Rendimento medio pesato su capitale e versamenti di un anno; null se nessuno è indicato.
  function rendimentoMedio(lista) {
    const note = lista.filter((i) => i.rendimento !== '' && i.rendimento != null);
    if (!note.length) return null;
    const peso = (i) => n(i.valore) + n(i.mensile) * 12;
    const totale = somma(note, peso);
    return totale > 0 ? somma(note, (i) => peso(i) * n(i.rendimento)) / totale : somma(note, (i) => i.rendimento) / note.length;
  }

  // Media sugli ultimi 12 mesi registrati (tredicesima inclusa nel suo mese).
  function redditoMensile(d) {
    const mesi = [...new Set(d.buste.map((b) => b.mese))].sort().slice(-12);
    if (!mesi.length) return 0;
    return somma(d.buste.filter((b) => mesi.includes(b.mese)), (b) => b.netto) / mesi.length;
  }

  function flussoMensile(d) {
    const entrate = redditoMensile(d);
    const rate = rateMensili(d);
    const bollette = bolletteMensili(d);
    const vita = n(d.impostazioni.speseVita);
    const versamenti = versamentiMensili(d);
    return { entrate, rate, bollette, vita, versamenti, libero: entrate - rate - bollette - vita - versamenti };
  }

  // Durata e interessi residui di un finanziamento a rata costante.
  function pianoDebito({ residuo, tasso, rata }) {
    const P = n(residuo), R = n(rata), r = n(tasso) / 100 / 12;
    if (P <= 0) return { mesi: 0, interessi: 0 };
    if (R <= P * r) return null; // la rata non copre gli interessi
    const esatti = r === 0 ? P / R : -Math.log(1 - (r * P) / R) / Math.log(1 + r);
    return { mesi: Math.ceil(esatti - 1e-9), interessi: Math.max(0, R * esatti - P) };
  }

  const indiceMese = (m) => {
    const [anno, mese] = m.split('-').map(Number);
    return anno * 12 + mese - 1;
  };

  // Mesi mancanti alla scadenza ('AAAA-MM'); null se non indicata.
  const mesiResidui = (scadenza, meseCorrente) => (scadenza ? Math.max(0, indiceMese(scadenza) - indiceMese(meseCorrente)) : null);

  function obiettivo(o, meseCorrente) {
    const manca = Math.max(0, n(o.target) - n(o.accantonato));
    const progresso = n(o.target) > 0 ? Math.min(1, n(o.accantonato) / n(o.target)) : 0;
    let alMese = null;
    if (o.scadenza) {
      const mesi = Math.max(1, indiceMese(o.scadenza) - indiceMese(meseCorrente));
      alMese = manca / mesi;
    }
    return { manca, progresso, alMese };
  }

  function riserva(d) {
    const f = flussoMensile(d);
    const target = (f.vita + f.bollette + f.rate) * n(d.impostazioni.mesiEmergenza);
    return { target, mesiCoperti: f.vita + f.bollette + f.rate > 0 ? liquidita(d) / (f.vita + f.bollette + f.rate) : null };
  }

  // Obiettivo = spese annue / tasso di prelievo + debiti ancora da estinguere.
  // Capitale = investimenti, PAC e assicurativi (la pensione è vincolata, la liquidità è riserva).
  function indipendenza(d) {
    const f = flussoMensile(d);
    const prelievo = n(d.impostazioni.prelievo) / 100;
    const speseAnnue = (f.vita + f.bollette) * 12;
    if (prelievo <= 0 || speseAnnue <= 0) return null;
    const target = speseAnnue / prelievo + totaleDebiti(d);
    const disponibili = d.investimenti.filter((i) => i.tipo !== 'pensione');
    const capitale = somma(disponibili, (i) => i.valore);
    const mensile = somma(disponibili, (i) => i.mensile) + Math.max(0, f.libero);
    const r = Math.pow(1 + n(d.impostazioni.rendimento) / 100, 1 / 12) - 1;
    let c = capitale, mesi = 0;
    while (c < target && mesi < 1200) { c = c * (1 + r) + mensile; mesi++; }
    return { target, capitale, mensile, progresso: Math.min(1, capitale / target), anni: c >= target ? mesi / 12 : null };
  }

  // Spese di vita ricavate dai saldi: ciò che è uscito dalla liquidità
  // oltre a rate, bollette e versamenti, tra due fotografie mensili.
  function speseDaSaldi(d) {
    const s = [...d.storico].sort((a, b) => a.mese.localeCompare(b.mese));
    if (s.length < 2) return null;
    const [prima, dopo] = s.slice(-2);
    const mesi = indiceMese(dopo.mese) - indiceMese(prima.mese);
    if (mesi <= 0) return null;
    const entrateRegistrate = somma(d.buste.filter((b) => b.mese > prima.mese && b.mese <= dopo.mese), (b) => b.netto);
    if (!entrateRegistrate) return null;
    const fisse = (rateMensili(d) + bolletteMensili(d) + versamentiMensili(d)) * mesi;
    return (n(prima.liquidita) + entrateRegistrate - fisse - n(dopo.liquidita)) / mesi;
  }

  const api = { mesiResidui, rendimentoMedio, liquidita, totaleInvestimenti, totaleBeni, totaleDebiti, patrimonioNetto, rateMensili,
    bolletteMensili, mediaUtenza, inserisciUtenza, versamentiMensili, redditoMensile, flussoMensile, pianoDebito, obiettivo,
    riserva, indipendenza, speseDaSaldi };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Calc = api;
})(this);
