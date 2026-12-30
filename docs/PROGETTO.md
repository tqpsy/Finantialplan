# Progetto

## Voci gestite
| Richiesta | Sezione |
|---|---|
| Saldo bancario, contanti | Conti e contanti |
| Investimenti, piani di accumulo, fondo pensione aggiuntivo, fondi assicurativi | Investimenti |
| Mutuo, prestiti | Mutuo e prestiti |
| Bollette | Luce e gas; Altre bollette e spese ricorrenti |
| Buste paga | Buste paga e altre entrate |
| Spese di vita (generiche) | Dati e ipotesi |
| Vacanze, accantonamento | Obiettivi |
| Indipendenza finanziaria | Home e simulatore |

Aggiunte non richieste: immobili e beni (senza la casa il mutuo renderebbe il patrimonio negativo)
e prestiti fatti ad altri.

## Regole di calcolo
- **Patrimonio netto** = conti + investimenti + beni e crediti − debiti residui.
- **Luce e gas** = media degli ultimi 12 importi inseriti, separata per luce e gas, sommata alle altre bollette.
- **Liquidità** = tutti i conti e i contanti, esclusi gli investimenti.
- **Entrate medie** = media degli ultimi 12 mesi registrati.
- **Spese di vita** = stima inserita a mano. In più, con due fotografie mensili:
  saldo precedente + entrate − rate, bollette, versamenti − saldo attuale.
  Usa rate, bollette e versamenti attuali: è un'approssimazione.
- **Rendimento atteso** (per investimento): usato per la colonna "Proiezione", fino alla scadenza (10 anni se non indicata) (lordo, costante) e, come media
  pesata, nei simulatori PAC e fondo pensione. L'indipendenza finanziaria usa invece il rendimento reale
  delle ipotesi.
- **Versamenti mensili**: solo quelli pagati dal conto, non quelli già trattenuti in busta paga.
- **Riserva di emergenza** = (vita + bollette + rate) × mesi scelti (6).
- **Indipendenza finanziaria**: traguardo = spese annue (vita + bollette) / 4% + debiti residui.
  Capitale = investimenti, PAC e assicurativi. Il rendimento (3% reale) è un'ipotesi modificabile.
- "Già messo da parte" di un obiettivo è una quota della liquidità, non si somma al patrimonio.

## Simulatori
Indipendenza finanziaria, piano di accumulo, fondo pensione, mutuo (fisso e variabile), pensione INPS, prestito. Partono dai dati inseriti;
muovere i cursori non modifica l'archivio. L'aspetto si ispira a una pagina indicata dal committente
(risultato in evidenza, cursori); codice e calcoli sono scritti da zero.

- Valori fiscali 2026: IRPEF 23/33/43%, deducibilità previdenza complementare 5.300 € (`js/sim.js`).
- Punteggio di salute (0–100): 25 punti ciascuno per risparmio (pieno al 20%), riserva di emergenza,
  peso delle rate (zero al 40% del reddito) e avanzamento verso l'indipendenza.
- Con pensione pubblica: capitale = spese fino alla pensione + parte scoperta dopo, attualizzate.

- Mutuo variabile: tasso rivisto ogni anno secondo lo scenario scelto, rata ricalcolata sul residuo.
- INPS: metodo contributivo in euro di oggi; coefficienti 2027–2028 (decreto 16 ottobre 2026, confrontati su
  pensionechiara.it ed escap.it). Da aggiornare al prossimo biennio in `js/sim.js`.

## Aspetto
Nove stili (Chiaro, Giornale, Pop, Terminale, Aurora, Quaderno, Scontrino, Svizzero, Libro mastro) in `style.css`, scelti con "Aa" o da "Altro".
Font inclusi in `fonts/` (licenza SIL OFL), così funzionano offline.

## Prossimi passi possibili
1. Scadenze di bollette e rate.
2. Ripartizione del risparmio libero tra gli obiettivi, scenari "cosa succede se".
3. Protezione con password e cifratura dei dati e dei backup.
4. Importazione dell'estratto conto (CSV).
