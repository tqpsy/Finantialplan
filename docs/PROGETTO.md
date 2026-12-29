# Progetto

## Voci gestite
| Richiesta | Sezione |
|---|---|
| Saldo bancario, contanti | Conti e contanti |
| Investimenti, piani di accumulo, fondo pensione aggiuntivo, fondi assicurativi | Investimenti |
| Mutuo, prestiti | Mutuo e prestiti |
| Bollette | Bollette e spese ricorrenti |
| Buste paga | Buste paga e altre entrate |
| Spese di vita (generiche) | Dati e ipotesi |
| Vacanze, accantonamento | Obiettivi |
| Indipendenza finanziaria | Calcolata nel Riepilogo |

Aggiunte non richieste: immobili e beni (senza la casa il mutuo renderebbe il patrimonio negativo)
e prestiti fatti ad altri.

## Regole di calcolo
- **Patrimonio netto** = conti + investimenti + beni e crediti − debiti residui.
- **Liquidità** = tutti i conti e i contanti, esclusi gli investimenti.
- **Entrate medie** = media degli ultimi 12 mesi registrati.
- **Spese di vita** = stima inserita a mano. In più, con due fotografie mensili:
  saldo precedente + entrate − rate, bollette, versamenti − saldo attuale.
  Usa rate, bollette e versamenti attuali: è un'approssimazione.
- **Versamenti mensili**: solo quelli pagati dal conto, non quelli già trattenuti in busta paga.
- **Riserva di emergenza** = (vita + bollette + rate) × mesi scelti (6).
- **Indipendenza finanziaria**: traguardo = spese annue (vita + bollette) / 4% + debiti residui.
  Capitale = investimenti, PAC e assicurativi. Il rendimento (3% reale) è un'ipotesi modificabile.
- "Già messo da parte" di un obiettivo è una quota della liquidità, non si somma al patrimonio.

## Prossimi passi possibili
1. Grafici dell'andamento del patrimonio.
2. Scadenze di bollette e rate.
3. Ripartizione del risparmio libero tra gli obiettivi, scenari "cosa succede se".
4. Protezione con password e cifratura dei dati e dei backup.
5. Importazione dell'estratto conto (CSV).
