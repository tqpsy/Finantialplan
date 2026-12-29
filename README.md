# Il mio patrimonio

App offline per finanza personale, patrimonio e obiettivi. HTML e JavaScript senza dipendenze.
I dati restano solo nel browser del dispositivo.

## Avvio
- **Più semplice:** apri `index.html` nel browser.
- **Installabile (PC/telefono):** pubblica la cartella su un indirizzo HTTPS, oppure in locale
  `python3 -m http.server 8000` e apri `http://localhost:8000`. Dopo la prima visita funziona offline.

I due modi hanno archivi separati: per passare dall'uno all'altro usa esporta/importa backup.

## Test
    node --test tests/*.test.js

Struttura, regole di calcolo e prossimi passi: [docs/PROGETTO.md](docs/PROGETTO.md).
