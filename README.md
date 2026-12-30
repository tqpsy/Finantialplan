<p align="center"><img src="icon-192.png" width="96" alt="Salvadanaio"></p>

# Il mio patrimonio

App per la finanza personale: patrimonio, entrate e spese, obiettivi e simulatori.
Funziona **offline** e i dati restano **solo sul tuo dispositivo**.

**Apri l'app:** https://tqpsy.github.io/Finantialplan/

![Tre dei nove stili grafici, con dati di esempio](docs/anteprima.png)

## Cosa fa
- Conti, contanti, investimenti, piani di accumulo, fondo pensione, fondi assicurativi, immobili.
- Mutuo, prestiti, luce e gas mese per mese, altre bollette, buste paga, spese di vita.
- Patrimonio netto, bilancio mensile, andamento, punteggio di salute finanziaria.
- Obiettivi: vacanze, accantonamento, riserva di emergenza, indipendenza finanziaria.
- Simulatori: indipendenza finanziaria, piano di accumulo, fondo pensione, mutuo fisso e variabile,
  pensione INPS, prestito.
- Nove stili grafici e pulsante per sfocare il patrimonio.

## Installazione sul telefono
- **Android (Chrome):** menu ⋮ → *Installa app*.
- **iPhone (Safari):** *Condividi* → *Aggiungi alla schermata Home*.

## I tuoi dati
Non vengono inviati a nessuno e non sono cifrati. Da **Altro → Backup** esportali ogni tanto:
se rimuovi l'app o cancelli i dati del sito, li perdi. **Non caricare i backup su GitHub.**

## Per chi modifica il codice
HTML, CSS e JavaScript senza dipendenze, nessuna compilazione.

    python3 -m http.server 8000     # poi http://localhost:8000
    node --test tests/*.test.js

| Cartella o file | Contenuto |
|---|---|
| `index.html`, `style.css` | pagina e stili |
| `js/` | dati, calcoli, simulatori, interfaccia |
| `manifest.webmanifest`, `sw.js`, `icon*` | installazione e uso offline |
| `fonts/` | caratteri inclusi, licenza SIL OFL |
| `tests/` | test dei calcoli |
| `docs/PROGETTO.md` | regole di calcolo e scelte |

A ogni modifica dei file dell'app aumenta `VERSIONE` in `sw.js`, altrimenti chi l'ha installata non la riceve.

Le simulazioni sono indicative e non costituiscono consulenza finanziaria.
