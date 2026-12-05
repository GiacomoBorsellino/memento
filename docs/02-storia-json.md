# 2. Il formato di `story.json`

La storia è un unico file, `code/public/story.json`. Il motore lo legge all'avvio: per cambiare la storia non serve toccare il codice, ma va sempre lanciato `npm run validate` (vedi [Strumenti](07-strumenti.md)).

## Struttura generale

```json
{
  "title": "Memento — Capitolo 1",
  "start": "C1_00_presentazione",
  "nodes": [ { "id": "C1_00_presentazione", "...": "..." }, { "id": "C1_01_risveglio", "...": "..." } ]
}
```

| Campo | Obbligatorio | Significato |
| ----- | ------------ | ----------- |
| `title` | no | Titolo della storia (lo mostra il grafo) |
| `start` | no | Id del primo nodo; se manca, il primo dell'array |
| `map` | no | La mappa della città (vedi [La mappa](#la-mappa-della-città)) |
| `notes` | no | Gli appunti che il giocatore può raccogliere (vedi [Gli appunti](#gli-appunti)) |
| `nodes` | sì | Elenco dei nodi; l'ordine non conta, contano gli `id` |

## Il nodo

```json
{
  "id": "C1_09_bridge_street_13",
  "title": "Bridge Street 13: il Maisie Kelly",
  "theme": "pub",
  "onEnter": { "setFlags": "pub_visitato" },
  "texts": ["Prima frase.", "Seconda frase.", "Terza frase."],
  "cards": [ ... ]
}
```

| Campo | Obbligatorio | Significato |
| ----- | ------------ | ----------- |
| `id` | sì | Identificatore unico secondo la regola qui sotto (`"C1_01_risveglio"`, `"C1_14_nuovo_pub"`). I salvataggi puntano a questo |
| `title` | no | Nome della scena: non compare nel gioco, ma nel grafo e nei messaggi del validatore |
| `theme` | consigliato | Atmosfera: colori dello sfondo e musica (vedi [Temi](#temi)) |
| `texts` | sì (tranne la [presentazione del capitolo](#presentazione-del-capitolo)) | Paragrafi mostrati uno alla volta; il primo ha il capolettera. Ogni paragrafo è una stringa o un **testo condizionato** (vedi sotto) |
| `onEnter` | no | Effetti applicati appena si entra nel nodo (vedi [Effetti](#effetti)) |
| `image` | no | Un'immagine della scena, in sovraimpressione (vedi [Immagine della scena](#immagine-della-scena)) |
| una meccanica | sì | Esattamente **una** tra `cards`, `dice`, `pin`, `dial`, `astroClock`, `nextNode` (anche con `chapter`), `isEnd` |

### Gli id dei nodi

Regola dell'autore (6/12/2026): **`C<capitolo>_<numero>_<testo>`**, per esempio `C1_07_dipinto_moonshine`.

- **capitolo**: il capitolo a cui appartiene il nodo.
- **numero**: un contatore per capitolo, di almeno due cifre, **mai riusato**. Dice in che ordine i nodi sono stati creati, non dove stanno nella storia: una scena aggiunta dopo prende il numero libero successivo anche se nella storia sta fra due scene più vecchie. `00` è la presentazione del capitolo.
- **testo**: le parole del titolo, in minuscolo, senza accenti né articoli, unite da `_`.

Per crearne uno: `npm run nuovo-nodo -- <capitolo> "<titolo>"` (vedi [Strumenti](07-strumenti.md#un-nodo-nuovo)). Il validatore rifiuta gli id fuori schema e i numeri ripetuti nello stesso capitolo. Le immagini delle scene usano capitolo e numero del nodo (vedi [Immagine della scena](#immagine-della-scena)).

Fino al 6/12/2026 gli id erano `S01`…`S15` (Capitolo 1, dalla bozza) e `S2_…` (Capitolo 2). La corrispondenza è in fondo a `code/graph.md`.

### Testi condizionati

Un paragrafo può comparire solo in certe situazioni, con le stesse condizioni delle carte:

```json
"texts": [
  "Ogni passante sembra guardarti le mani, le scarpe, la faccia.",
  { "text": "La mano ferita la tieni in tasca, per nascondere il sangue.", "requiresFlag": "mano_ferita" },
  "Main Street, numero 7: la Arklow Library."
]
```

I paragrafi visibili si decidono **all'arrivo nel nodo**, con lo stato di quel momento: una scelta fatta nel nodo non fa comparire né sparire testi a metà scena. Nel grafo i nodi con testi condizionati hanno il segno 🔒¶, e nel pannello ogni testo condizionato mostra la sua condizione. Il validatore controlla che in nessuna situazione un nodo resti senza paragrafi.

### Immagine della scena

**Una sola immagine per nodo** (regola dell'autore): se una scena mostra più cose, si uniscono in un'unica immagine, come i due poster dello studio di Lady Trish in `C2_26_meringata`. Compare in sovraimpressione dopo il paragrafo numero `after` (se manca, dopo l'ultimo, prima delle scelte):

```json
"image": { "src": "./assets/img/dipinto_libro_capitolo_1_nodo_35.png", "alt": "Autoritratto con G. B., 1798", "after": 5 }
```

Un elenco di immagini è un errore del validatore.

- Mostrato il paragrafo `after`, una pausa di 1,6 s per leggerlo, poi l'immagine sale in dissolvenza su un velo scuro; **i testi aspettano** finché non la si chiude (tocco, clic, Esc o «Tocca per chiudere»).
- Chiusa, resta tra i testi come **miniatura**, sotto il suo paragrafo: toccandola si riapre.
- `alt` descrive l'immagine per i lettori di schermo.
- File in `public/assets/img/`, nome **`<titolo>_capitolo_<capitolo>_nodo_<numero>`**, con capitolo e numero del nodo (per `C1_35_libro_1798`: `dipinto_libro_capitolo_1_nodo_35.png`). Il validatore controlla che il file esista e che `after` sia un paragrafo del nodo; se il nome non segue la regola dà un avviso.

Se per errore un nodo ha più meccaniche, vale quest'ordine: `isEnd` → `cards` → `dice` → `pin` → `dial` → `astroClock` → `nextNode`. Il validatore lo segnala comunque come errore.

## Le meccaniche

### Carte

Il giocatore sceglie una carta dal ventaglio.

```json
"cards": [
  {
    "textCard": "Parla con Liam",
    "effectCard": "Cosa è successo ieri sera?",
    "cardPath": "./assets/cards/card_caput_mundi.png",
    "nextNode": "C1_10_rissa"
  },
  {
    "textCard": "Sblocca il cellulare",
    "effectCard": "Quattro cifre",
    "requiresItem": "tessera_g",
    "nextNode": "C1_13_pin_telefono"
  }
]
```

| Campo | Significato |
| ----- | ----------- |
| `textCard` | Nome della scelta (obbligatorio) |
| `effectCard` | Sottotitolo, mostrato sotto il nome quando la carta è in evidenza |
| `cardPath` | Immagine della carta, relativa a `public/`. Senza immagine la carta è disegnata in CSS con il nome e due ornamenti |
| `nextNode` | Dove porta |
| effetti | `addToInventory`, `removeFromInventory`, `setFlags`, applicati al momento della scelta |
| condizioni | `requiresItem`, `hideIfItem`, `requiresFlag`, `hideIfFlag`, `minFlags` (vedi [Condizioni](#condizioni)) |

Le illustrazioni sono arcani disegnati dall'autore, e ognuno ha un significato:

| Immagine | Arcano | Quando |
| -------- | ------ | ------ |
| `card_occhio.png` | II · L'Occhio | osservare, esaminare (il dipinto, le tombe, l'orologio, la bacheca) |
| `card_giullare.png` | III · Il Giullare | inganno e azzardo (il totem con la tessera di un altro, il biliardo con l'ubriaco) |
| `card_libraio.png` | V · Il Libraio | leggere, cercare |
| `card_inventore.png` | VI · L'Inventore | agire |
| `card_caput_mundi.png` | VII · Caput Mundi | parlare con qualcuno |

### Dado

Il giocatore lancia un d6; il risultato sceglie la regola.

```json
"dice": [
  { "range": [1, 3], "text": "Ti liquida senza aggiungere altro.", "nextNode": "C1_11_bagno" },
  { "range": [4, 6], "text": "Cogli un dettaglio...", "nextNode": "C1_11_bagno" }
],
"continueLabel": "Vai a pulire il bagno"
```

- Gli intervalli devono coprire **tutti** i valori da 1 a 6, **senza sovrapposizioni**.
- Se la regola ha `text`, il gioco lo mostra in un riquadro **Indizio** e aspetta il pulsante «Continua». L'etichetta del pulsante è il `continueLabel` della regola o, se manca, quello del nodo.
- Senza `text`, il gioco passa subito al nodo successivo.
- Ogni regola può avere effetti, come una carta.

Nel Capitolo 1 i dadi non cambiano strada: tutti gli esiti portano allo stesso nodo e cambiano solo l'indizio, cioè quanto il protagonista riesce a cogliere.

### PIN

Un tastierino numerico (anche da tastiera fisica).

```json
"pin": {
  "code": "1234",
  "nextNode": "C1_18_sms_ellyn",
  "prompt": "Inserisci il PIN",
  "errorText": "Non si sblocca.",
  "hint": "Un suggerimento che non dà la soluzione",
  "hintAfter": 3,
  "successText": "Sbloccato",
  "leave": { "label": "Rimetti via il telefono", "nextNode": "C1_14_nuovo_pub" }
}
```

| Campo | Significato |
| ----- | ----------- |
| `code` | Le cifre corrette; la loro quantità decide quanti pallini mostrare |
| `nextNode` | Dove si va con il codice giusto |
| `prompt` | Messaggio iniziale (predefinito «Inserisci il PIN») |
| `errorText` | Messaggio dopo un errore (predefinito «PIN errato») |
| `hint`, `hintAfter` | Dopo `hintAfter` errori (predefinito 3) il messaggio diventa `hint`. Mai con l'impostazione «Suggerimenti negli enigmi» spenta |
| `successText` | Messaggio di sblocco (predefinito «Sbloccato») |
| `leave` | Facoltativo: un pulsante sotto il tastierino per andarsene e tornare più tardi |

Attenzione: `story.json` è un file pubblico del sito, quindi chi lo apre vede il codice. Per un librogame va bene, ma non è un segreto. Lo stesso vale per le soluzioni dei due enigmi qui sotto.

### Chiavistello a quadrante (`dial`)

Il chiavistello dell'archivio nella sagrestia (Capitolo 2): un quadrante numerato da girare con due manopole, un pulsante per provare ad aprire e, accanto, un orologio a pendolo. **La risposta dipende dall'ora del pendolo, e l'ora dipende dallo stato di gioco**: la prima voce di `hours` le cui condizioni valgono vince.

```json
"dial": {
  "min": 0,
  "max": 12,
  "hours": [
    { "hour": 14, "answer": 11, "minFlags": { "count": 2, "of": ["frammento_patto", "frammento_colpa", "frammento_caduta"] },
      "label": "Il pendolo segna le due del pomeriggio.", "hints": ["…", "…"] },
    { "hour": 12, "answer": 10, "label": "Il pendolo segna mezzogiorno.", "hints": ["…", "…"] }
  ],
  "prompt": "Gira il quadrante sul numero giusto, poi la maniglia.",
  "errorText": "Niente. Il chiavistello non si muove.",
  "hintAfter": 2,
  "tryLabel": "Gira la maniglia",
  "successText": "Un clic secco…",
  "nextNode": "C2_27_archivio",
  "leave": { "label": "Torna in strada", "nextNode": "C2_02_panchina_parchetto" }
}
```

| Campo | Significato |
| ----- | ----------- |
| `min`, `max` | I numeri del quadrante (predefiniti 0 e 12); girando oltre l'ultimo si ricomincia dal primo |
| `hours` | Le ore possibili: `hour` (0–23, disegnata sull'orologio), `answer` (il numero che apre), `label` (didascalia), `hints` facoltativi e le solite condizioni. L'ora si sceglie **all'arrivo nel nodo**. L'ultima voce deve essere senza condizioni |
| `hints`, `hintAfter` | Una riflessione del protagonista per ogni errore a partire dal numero `hintAfter` (predefinito 2: al primo errore solo `errorText`); l'ultima si ripete e **non deve dare la soluzione**, al massimo dire dove guardare. Quelli dell'ora hanno la precedenza su quelli del chiavistello. Mai con l'impostazione «Suggerimenti negli enigmi» spenta |
| `prompt`, `errorText`, `successText`, `tryLabel` | Messaggi e pulsante |
| `leave` | Facoltativo: per andarsene e tornare più tardi |

### Orologio astronomico (`astroClock`)

L'orologio che apre la cripta (Capitolo 2): alcuni **dischi**, ciascuno con una o più rotelle da girare e una leva «Fissa». I dischi vanno fissati **nell'ordine giusto**, ognuno sul valore giusto: un passo giusto fa **scatto** e il disco resta fermo; uno sbagliato fa tornare indietro tutto il meccanismo con un **tonfo**, e si ricomincia.

```json
"astroClock": {
  "rings": [
    { "id": "orologio", "label": "Orologio", "type": "clock", "wheels": [["00", "01", "…", "23"], ["00", "15", "30", "45"]] },
    { "id": "sole", "label": "Sole", "type": "sun", "wheels": [["0", "1/4", "2/4", "3/4", "1"]] },
    { "id": "luna", "label": "Luna", "type": "moon", "wheels": [["Luna nuova", "…", "Ultimo quarto", "Falce calante"]] },
    { "id": "zodiaco", "label": "Zodiaco", "type": "zodiac", "wheels": [["Ariete", "…", "Pesci"]] }
  ],
  "solution": [
    { "ring": "sole", "value": "3/4" },
    { "ring": "orologio", "value": ["18", "45"] },
    { "ring": "zodiaco", "value": "Scorpione" },
    { "ring": "luna", "value": "Ultimo quarto" }
  ],
  "prompt": "Quattro dischi, un solo ordine.",
  "stepText": "Scatto. Il disco resta fermo.",
  "errorText": "Il meccanismo torna indietro con un tonfo.",
  "hintAfter": 2,
  "hints": ["…", "…", "…"],
  "successText": "L'ultimo scatto rimbomba nella navata…",
  "nextNode": "C2_28_cripta",
  "leave": { "label": "Allontanati dall'orologio", "nextNode": "C2_02_panchina_parchetto" }
}
```

| Campo | Significato |
| ----- | ----------- |
| `rings` | I dischi, mostrati in quest'ordine (che **non** è l'ordine della soluzione). `wheels` è un array di rotelle, ognuna con i suoi valori |
| `type` | Il disegno del disco: `clock` (lancette, dalle rotelle ore e minuti), `sun` (il sole sul suo arco, dall'alba a sinistra al tramonto a destra), `moon` (la fase: i valori vanno dalla luna nuova in poi, a passi uguali), `zodiac` (il simbolo del segno, dal nome italiano). Un altro tipo mostra solo i valori |
| `solution` | I passi in ordine: `ring` e `value` (una stringa, o un array con un valore per rotella) |
| `hints`, `hintAfter` | Come nel chiavistello: dal numero `hintAfter` di errori (predefinito 2) un messaggio per errore, l'ultimo si ripete e non dà la soluzione; prima, e con i suggerimenti spenti, solo `errorText` |
| `prompt`, `stepText`, `errorText`, `successText`, `fixLabel` | Messaggi e pulsante |
| `leave` | Facoltativo: per andarsene e tornare più tardi |

Il validatore controlla che la soluzione usi dischi esistenti, ciascuno una volta sola, con valori che le sue rotelle possono mostrare.

### Continua

Un solo pulsante.

```json
{ "id": "C1_18_sms_ellyn", "texts": ["..."], "nextNode": "C1_20_collin_street_6", "continueLabel": "Vai in Collin Street 6" }
```

Con `"autoAdvance": true` il nodo passa avanti da solo dopo l'ultimo testo, senza pulsante.

### Fine

```json
{ "id": "C1_35_libro_1798", "texts": ["..."], "isEnd": true, "endLabel": "Fine Capitolo 1" }
```

Mostra la scritta `endLabel` (predefinita «Fine Capitolo») e il pulsante per il menu.

Se la storia prosegue, `nextChapter` mette al posto del pulsante per il menu **un solo pulsante, «Procedi»** (`label`, predefinito «Procedi»), che porta alla presentazione del capitolo successivo; il menu principale resta raggiungibile dal menu laterale. Inventario e flag passano al nuovo capitolo così come sono (fiammiferi, `meringata`, `totem_fallito`…):

```json
{ "id": "C1_35_libro_1798", "texts": ["..."], "isEnd": true, "endLabel": "Fine Capitolo 1",
  "nextChapter": { "label": "Procedi", "nextNode": "C2_00_presentazione" } }
```

Per il validatore il nodo resta un finale (il Capitolo 1 si può finire), ma l'esplorazione prosegue nel capitolo successivo. L'ultimo capitolo scritto (oggi `C2_40_impronte`) non ha `nextChapter` e mostra «Menu Principale».

### Presentazione del capitolo

All'inizio di ogni capitolo: uno sotto l'altro e uno dopo l'altro compaiono «Capitolo N», il sottotitolo tra virgolette e la carta del capitolo in dissolvenza; poi il pulsante (`continueLabel`, predefinito «Inizia») porta alla prima scena (`nextNode`). Niente `texts`, niente `location` (sulla mappa resta il luogo precedente).

```json
{ "id": "C2_00_presentazione", "title": "Capitolo 2", "theme": "mist",
  "chapter": { "number": 2, "title": "Il lato oscuro della Luna", "cardPath": "./assets/cards/card_occhio.png" },
  "continueLabel": "Inizia", "nextNode": "C2_01_libro_chiuso" }
```

| Campo di `chapter` | Obbligatorio | Significato |
| ------------------ | ------------ | ----------- |
| `number` | sì | Il numero in «Capitolo N» (intero da 1) |
| `title` | no | Il sottotitolo, mostrato tra virgolette |
| `cardPath` | no | La carta che compare in dissolvenza |

Il Capitolo 1 parte da `C1_00_presentazione`, che è lo `start` della storia; `C1_35_libro_1798` porta a `C2_00_presentazione`, che porta a `C2_01_libro_chiuso`. Il validatore controlla il numero, l'immagine e che ci sia `nextNode`.

## Effetti

Valgono su una carta, su una regola del dado e in `onEnter`.

| Campo | Valore | Effetto |
| ----- | ------ | ------- |
| `addToInventory` | un oggetto o un array di oggetti | Aggiunge. Se l'oggetto ha `quantity` ed è già presente, le quantità si sommano; se non ce l'ha, non viene duplicato |
| `removeFromInventory` | `"id"`, `{ "id": "...", "quantity": 1 }` o un array | Con l'id toglie l'oggetto; con la quantità la decrementa (a zero l'oggetto sparisce) |
| `setFlags` | `"flag"` o un array | Registra un fatto accaduto. I flag non si cancellano |
| `addNotes` | `"id"` o un array | Il protagonista prende un appunto (vedi [Gli appunti](#gli-appunti)) |

L'ordine è fisso: prima si tolgono gli oggetti, poi si aggiungono, poi si impostano i flag (appunti compresi).

### L'oggetto

```json
{
  "id": "fiammiferi",
  "name": "Fiammiferi",
  "description": "Una scatoletta del pub Maisie Kelly, Bridge Street 13.",
  "icon": "🔥",
  "quantity": 2
}
```

`imagePath` (relativo a `public/`) mostra un'immagine nell'inventario; senza, si usa `icon`, e senza nemmeno quella la prima lettera del nome.

## Condizioni

Si mettono sulle **carte** (una carta che non le soddisfa non compare) e sui **testi condizionati**.

| Campo | La carta compare solo se... |
| ----- | --------------------------- |
| `requiresItem` | hai l'oggetto |
| `hideIfItem` | **non** hai l'oggetto |
| `requiresFlag` | il flag è impostato |
| `hideIfFlag` | il flag **non** è impostato |
| `minFlags` | almeno `count` flag tra quelli di `of` sono impostati: `{ "count": 2, "of": ["frammento_patto", "frammento_colpa", "frammento_caduta"] }` |

Si possono combinare: devono valere tutte. `minFlags` serve a misurare i progressi senza contatori, per esempio quanti pezzi di una storia il giocatore ha già trovato (è così che il pendolo della sagrestia passa da mezzogiorno alle due).

### Schemi utili (dal Capitolo 1)

- **Una scena visitabile una volta sola**: la scena imposta un flag in `onEnter`, la carta che ci porta ha `hideIfFlag` sullo stesso flag (`C1_15_liam_nuovo`, `C1_16_tadhg_nuovo`, `C1_17_pescatore` con `liam_bis`, `tadhg_bis`, `ubriaco`).
- **Due scene in ordine libero, entrambe obbligatorie**: dal pub si può andare prima da Liam o prima da Tadhg. In `C1_11_bagno` la carta per Tadhg ha `hideIfFlag: "tadhg"` e quella per il telefono `requiresFlag: "tadhg"`; in `C1_12_tadhg_mcseagull` la carta per Liam ha `hideIfItem: "tessera_g"` e quella per il telefono `requiresItem: "tessera_g"`. Così il telefono compare solo dopo aver fatto entrambe le cose.
- **Un luogo da cui si esce e si rientra**: `C1_14_nuovo_pub` è un nodo «snodo» con più carte che riportano a sé stesso o al PIN.

## Gli appunti

Facoltativi: le informazioni che vale la pena ritrovare più avanti (un enigma, un'iscrizione, un indirizzo, il poster delle fasi della luna di Lady Trish). Il giocatore le rilegge dallo zaino, nella scheda «Appunti».

```json
"notes": [
  {
    "id": "calendario_lunare",
    "title": "Le fasi della luna",
    "source": "Un poster nello studio di Lady Trish",
    "text": "Sotto le fasi principali della luna, i giorni del ciclo. Sotto l'ultimo quarto c'è il 22."
  }
]
```

| Campo | Significato |
| ----- | ----------- |
| `id` | Identificatore usato da `addNotes` |
| `title` | Titolo dell'appunto |
| `source` | Facoltativo: da dove viene (una persona, un libro, un luogo) |
| `text` | Una stringa o un array di paragrafi |

Un nodo lo fa prendere con l'effetto `addNotes`, di solito in `onEnter`: `"onEnter": { "addNotes": ["calendario_lunare", "cammino_sole"] }`. Lo stesso appunto può venire da più scene (l'indirizzo di Lady Trish: la bacheca o la moglie di Cillian): conta la prima.

Come i luoghi della mappa, un appunto preso è solo un flag, `appunto:<id>`: si salva con la partita senza cambiare il record di IndexedDB, e l'ordine dei flag è l'ordine in cui gli appunti sono stati presi. Il testo invece resta in `story.json`: se lo correggi, anche le partite salvate mostrano la versione nuova. Il validatore segnala gli `addNotes` verso appunti che non esistono (errore) e gli appunti che nessuna scena fa prendere (avviso).

## La mappa della città

Facoltativa: se la storia ha `map`, in partita compare il pulsante 🗺️ accanto allo zaino.

```json
"map": {
  "image": "./assets/map/arklow.png",
  "width": 1000,
  "height": 700,
  "locations": [
    { "id": "pub", "name": "Maisie Kelly", "x": 452, "y": 372, "note": "Bridge Street 13" },
    { "id": "cartomante", "name": "Lady Trish D., la cartomante", "note": "Indirizzo sconosciuto" }
  ]
}
```

| Campo | Significato |
| ----- | ----------- |
| `image` | Facoltativo: un disegno al posto della carta di Arklow disegnata in SVG. Va in `public/`, con le proporzioni di `width` × `height` |
| `width`, `height` | Il sistema di coordinate della mappa (predefinito 1000 × 700) |
| `locations[].id` | Identificatore usato dai nodi |
| `locations[].name`, `note` | Nome sulla mappa e nota nell'elenco sotto la mappa |
| `locations[].x`, `y` | Posizione sulla mappa. Senza coordinate il luogo compare solo nell'elenco (per esempio un indirizzo che non si conosce ancora) |
| `locations[].requiresFlag` | Facoltativo: il luogo va sulla carta solo quando il flag è impostato (o quando lo visiti); prima resta solo nell'elenco. Serve per i luoghi di cui si sente parlare molto prima di saperne l'indirizzo: la cartomante, nominata da Cillian nel Capitolo 1, compare in Griffith Street solo con `indirizzo_trish` |
| `locations[].transit` | `true` per un tratto di strada tra due luoghi (gli intermezzi): dirada la nebbia, allunga il percorso e può essere il «sei qui», ma non ha nome sulla carta, non compare nell'elenco e non accende il puntino «novità» |

Sui nodi:

| Campo | Significato |
| ----- | ----------- |
| `location` | Dove si svolge la scena: il luogo diventa **visitato** (a inchiostro) ed è il «sei qui» |
| `reveals` | Uno o più luoghi di cui il giocatore **sente parlare** (a matita con «?») |

Si assegna il luogo a ogni nodo; un nodo senza `location` lascia il segno «sei qui» sull'ultimo luogo visitato (il validatore lo segnala come avviso). Visitati e sentiti diventano flag automatici, `visitato:<id>` e `sentito:<id>`, quindi si possono usare anche nelle condizioni delle carte (per esempio `"requiresFlag": "visitato:biblioteca"`).

## Temi

`theme` sceglie i colori dello sfondo (`src/components/Background/themes.js`) e la musica (`src/components/music.js`). Le chiavi sono le stesse nei due file.

| Chiave | Colori | Musica | Extra |
| ------ | ------ | ------ | ----- |
| `title` | indaco quasi nero | arpeggi di cimbalom su un bordone | menu principale |
| `hotel` | ambra stanca | pianoforte scordato, orologio a cucù | |
| `pub` | verde scuro e ottone | giga in 6/8: bodhrán, pizzicato, violino | |
| `legend` | buio color sangue | rintocchi gravi, bordone dissonante, lamento di violino | |
| `street` | grigio-blu, mare d'Irlanda | pioggia, battito, ostinato basso | pioggia disegnata sullo sfondo |
| `fog` | grigio freddo | come `street`, ma senza scroscio di pioggia | banchi di nebbia più densi (`haze`) |
| `library` | ardesia | campane, violino lungo, scala ungherese | |
| `mist` | viola freddo | bordone dissonante, campane lontane | |

Restano disponibili i temi della vecchia demo (`forest`, `forge`, `throne`, `dusk`, `dawn`), associati al mood musicale più vicino.

Per aggiungere un tema: una voce in `THEMES` (`themes.js`, con `sky`, `fog`, `mist` come colori RGB e facoltativamente `rain` e `haze` da 0 a 1), un mood in `MOODS` e una riga in `THEME_TO_MOOD` (`music.js`). Il validatore rifiuta i temi che non esistono in `themes.js`.
