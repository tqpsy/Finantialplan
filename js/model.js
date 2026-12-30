// Schema dei dati: l'interfaccia (moduli e tabelle) è generata da qui.
(function (root) {
  const FREQUENZE = { 1: 'Mensile', 2: 'Bimestrale', 3: 'Trimestrale', 6: 'Semestrale', 12: 'Annuale' };

  const f = (key, label, type = 'number', extra = {}) => ({ key, label, type, ...extra });
  const nome = f('nome', 'Nome', 'text', { required: true });

  const SEZIONI = {
    conti: { titolo: 'Conti e contanti', campi: [nome,
      f('tipo', 'Tipo', 'select', { options: { banca: 'Conto bancario', contanti: 'Contanti', altro: 'Altro (carta, deposito)' } }),
      f('saldo', 'Saldo €', 'number', { required: true })] },
    investimenti: { titolo: 'Investimenti, PAC, pensione e assicurazioni', campi: [nome,
      f('tipo', 'Tipo', 'select', { options: { investimento: 'Investimento', pac: 'Piano di accumulo', pensione: 'Fondo pensione', assicurativo: 'Fondo assicurativo' } }),
      f('valore', 'Valore attuale €', 'number', { required: true }),
      f('versato', 'Totale versato €'),
      f('rendimento', 'Rendimento annuo atteso %'),
      f('scadenza', 'Scadenza (fine della durata)', 'month'),
      f('mensile', 'Versamento mensile dal conto €')] },
    beni: { titolo: 'Immobili, beni e crediti', campi: [nome,
      f('tipo', 'Tipo', 'select', { options: { immobile: 'Immobile', bene: 'Altro bene', credito: 'Prestito fatto ad altri' } }),
      f('valore', 'Valore €', 'number', { required: true })] },
    debiti: { titolo: 'Mutuo e prestiti', campi: [nome,
      f('tipo', 'Tipo', 'select', { options: { mutuo: 'Mutuo', prestito: 'Prestito' } }),
      f('residuo', 'Debito residuo €', 'number', { required: true }),
      f('tasso', 'Tasso annuo %'),
      f('rata', 'Rata mensile €', 'number', { required: true })] },
    utenze: { titolo: 'Luce e gas', nota: 'Una riga per mese. Se una bolletta copre due mesi, inseriscine metà in ciascuno. La media degli ultimi 12 importi entra da sola nel bilancio.', campi: [
      f('mese', 'Mese', 'month', { required: true }),
      f('luce', 'Luce €'),
      f('gas', 'Gas €')] },
    bollette: { titolo: 'Altre bollette e spese ricorrenti', nota: 'Acqua, internet, abbonamenti… Luce e gas vanno nella sezione qui sopra, per non contarli due volte.', campi: [nome,
      f('importo', 'Importo €', 'number', { required: true }),
      f('ogni', 'Frequenza', 'select', { options: FREQUENZE })] },
    buste: { titolo: 'Buste paga e altre entrate', campi: [
      f('mese', 'Mese', 'month', { required: true }),
      f('nome', 'Descrizione', 'text'),
      f('netto', 'Netto €', 'number', { required: true })] },
    obiettivi: { titolo: 'Obiettivi', campi: [nome,
      f('tipo', 'Tipo', 'select', { options: { vacanze: 'Vacanze', accantonamento: 'Accantonamento', altro: 'Altro' } }),
      f('target', 'Cifra da raggiungere €', 'number', { required: true }),
      f('accantonato', 'Già messo da parte €'),
      f('scadenza', 'Entro il', 'month')] },
  };

  const IMPOSTAZIONI = [
    f('speseVita', 'Spese di vita mensili (stima generica) €'),
    f('mesiEmergenza', 'Mesi di spese da tenere come riserva'),
    f('prelievo', 'Indipendenza finanziaria: prelievo annuo %'),
    f('rendimento', 'Rendimento annuo atteso, al netto dell’inflazione %'),
  ];

  function datiVuoti() {
    const dati = {
      versione: 1,
      impostazioni: { speseVita: 0, mesiEmergenza: 6, prelievo: 4, rendimento: 3 },
      storico: [], // fotografie mensili: { mese, liquidita, patrimonio }
    };
    for (const k of Object.keys(SEZIONI)) dati[k] = [];
    return dati;
  }

  // Accetta solo un backup riconoscibile; completa le parti mancanti.
  function normalizza(input) {
    if (!input || typeof input !== 'object' || input.versione !== 1) {
      throw new Error('File non riconosciuto');
    }
    const dati = datiVuoti();
    for (const k of [...Object.keys(SEZIONI), 'storico']) {
      if (input[k] === undefined) continue;
      if (!Array.isArray(input[k]) || input[k].some((v) => !v || typeof v !== 'object')) {
        throw new Error('Sezione non valida: ' + k);
      }
      dati[k] = input[k];
    }
    Object.assign(dati.impostazioni, input.impostazioni);
    return dati;
  }

  const api = { SEZIONI, IMPOSTAZIONI, FREQUENZE, datiVuoti, normalizza };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Modello = api;
})(this);
