# MEMENTO

<p align="center">
  <img src="./_material/findyourway.png" width="370">
</p>

### I diavoli di Arklow

_Un librogame interattivo di Dedalo's Games._

> _"Non tutto ciò che è dimenticato è perduto."_

<p align="center">
  <a href="https://mementotest.netlify.app/"><strong>▶ Gioca nel browser</strong></a><br>
  <sub>Gratis, senza installare niente. Funziona anche da telefono.</sub>
</p>

---

_Arklow, Irlanda. Mistero, thriller, esoterismo._

## Capitolo 1 — «Oltre la sfera del sogno»

Senti il tessuto ruvido stropicciarti la faccia. Un orologio a cucù segna le 9:06. Una fitta alla tempia, e un vuoto dove dovrebbe esserci la notte appena passata.

**Chi sono? Come mi chiamo? E come sono finito qui?**

Ti svegli ancora vestito in una stanza d'albergo di quart'ordine, senza un nome e senza un ricordo. Nelle tasche della giacca ci sono una scatoletta di fiammiferi di un pub, un ritaglio di giornale sulla squadra di calcio di Arklow e la tessera della biblioteca di uno sconosciuto. Sul cellulare, bloccato, solo l'anteprima di un messaggio di una certa Ellyn: _«Non credo di poterci essere, vai tu…»_

Seguendo quello che hai in tasca ricostruirai la notte appena passata: una rissa da ubriaco, un compagno di bevute che faceva ridere tutto il pub e di cui stamattina nessuno ricorda la faccia, e le vecchie storie che un vecchio ti sussurra in fondo al bancone, prima di zittirsi di colpo. Storie di patti stretti di notte, agli incroci.

### Chi incontrerai

| | |
| - | - |
| **Cillian** | Il proprietario dell'albergo. Ti guarda storto: alle quattro del mattino battevi i pugni sul suo uscio. |
| **Liam** | Dietro il bancone del Maisie Kelly: abiti stinti, occhi puntuti, gote rubiconde. Ti squadra come un conto rimasto aperto. |
| **Ellyn** | La cameriera del pub. Ti ha lasciato un messaggio, ma oggi è a riposo. |
| **Tadhg McSeagull** | Lo svitato del villaggio. Ieri sera ti ha visto, e sa qualcosa che non vuole dire. |
| **Lo sconosciuto** | Capelli rossi, un sorriso bianco che incantava tutti. Ieri sera era con te. Nessuno ricorda il suo nome. |

## Capitolo 2 — «Il lato oscuro della Luna»

Il secondo capitolo si apre dove finisce il primo. Niente anticipazioni: per scoprirlo bisogna arrivare in fondo al primo. Inventario e scelte passano da un capitolo all'altro.

---

## Come si gioca

- **Leggi.** La scena si svela una frase alla volta; in certe scene compare un'illustrazione.
- **Scegli una carta.** Ogni arcano è un modo di agire: osservare, ingannare o tentare la sorte, leggere e cercare, fare, parlare con qualcuno.
- **Lancia il dado.** Decide quanto riesci a cogliere, e a volte ti lascia un indizio.
- **Raccogli oggetti e appunti.** Certe strade si aprono solo se hai in tasca la cosa giusta; quello che scopri finisce negli appunti, nello zaino, per rileggerlo quando serve.
- **Risolvi gli enigmi.** La soluzione è sempre nella storia, per chi sa dove guardare. Se sbagli più volte arriva un suggerimento; chi vuole la sfida piena può spegnerli nelle impostazioni.
- **Ricostruisci la mappa.** Arklow è avvolta nella nebbia della tua memoria: ogni luogo che visiti torna a inchiostro sulla carta, quelli di cui senti parlare restano a matita.

La partita si salva da sola a ogni scena: puoi chiudere e riprendere più tardi con «Continua». Dal menu puoi anche salvare in tre slot e ricaricarli quando vuoi.

## L'atmosfera

Ogni luogo ha i suoi colori e la sua musica: un pianoforte stanco e un orologio a cucù nell'albergo, violino e bodhrán al pub, la pioggia sulle strade di Arklow. La colonna sonora è composta al momento, mentre giochi: nessuna partita suona uguale a un'altra.

## Prossimamente

- **Nuovi arcani** disegnati dall'autore, e il retro delle carte.
- **Versione installabile** su telefono.

---

## Per chi sviluppa

Memento è un'app web (React + Vite) senza server: la storia è un file di dati separato dal motore, i salvataggi restano nel browser, la musica è sintetizzata al momento.

```bash
cd code
npm install
npm run dev
```

Tutta la documentazione tecnica è in **[`docs/`](docs/README.md)**: architettura, formato della storia, motore, salvataggi, audio, strumenti e un'analisi del codice.

---

## Crediti

- **Storia, narrazione e illustrazioni (arcani e scene)**: Giacomo Borsellino — Dedalo's Games
- **Font dei titoli**: _Elementary Gothic Bookhand_ di Bill Roach (SIL Open Font License)
- **Musica ed effetti**: generati con la Web Audio API

## Licenza

Progetto personale — tutti i diritti riservati (vedi [`LICENSE`](LICENSE)).
Le illustrazioni delle carte e delle scene sono opere originali dell'autore. Il font dei titoli resta sotto la sua licenza (SIL Open Font License).
