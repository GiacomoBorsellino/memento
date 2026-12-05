# 3. Il motore: `src/engine.js`

`engine.js` contiene **tutte le regole** del librogame e nient'altro: non importa React, non tocca il DOM, non salva niente. Riceve dati e restituisce dati. Questo lo rende:

- **condivisibile**: lo usano il gioco (`GameScreen`, `App`), il validatore (Node) e il grafo della storia;
- **prevedibile**: le funzioni non modificano mai i loro argomenti, restituiscono oggetti nuovi;
- **facile da testare**: basta chiamare una funzione e guardare il risultato. I test sono in `code/tests/engine.test.js` (`npm test`, con il test runner integrato di Node, senza dipendenze).

## Lo stato di gioco

```js
{ inventory: Item[], flags: string[] }
// Item: { id, name, description, imagePath?, icon?, quantity? }
```

È anche esattamente ciò che si salva (più il nodo corrente). `EMPTY_STATE` è lo stato di partenza, congelato con `Object.freeze` per evitare modifiche accidentali.

## Le funzioni

### Storia

| Funzione | Cosa fa |
| -------- | ------- |
| `buildStory(raw)` | Trasforma il JSON in `{ title, start, nodes: Map<id, nodo> }`. Lancia un errore se manca l'array dei nodi, se un nodo non ha id, se un id è duplicato o se il nodo iniziale non esiste |

La `Map` permette di trovare un nodo per id in tempo costante (`story.nodes.get("C1_13_pin_telefono")`).

### Inventario, flag, effetti

| Funzione | Cosa fa |
| -------- | ------- |
| `hasItem(state, id)` | `true` se l'oggetto è nell'inventario |
| `hasFlag(state, flag)` | `true` se il flag è impostato |
| `applyEffects(state, source)` | Applica gli effetti di una carta, di una regola del dado o di un `onEnter`: prima `removeFromInventory`, poi `addToInventory`, poi `setFlags` e `addNotes` (gli appunti diventano flag `appunto:<id>`). Se non cambia niente restituisce **lo stesso oggetto** `state` (utile per confronti rapidi) |
| `enterNode(story, id, state)` | Lo stato dopo l'arrivo nel nodo `id`: prima il suo `onEnter`, poi i flag dei luoghi (`visitato:<location>`, `sentito:<reveals>`) |
| `mapProgress(story, state, nodeId)` | Per la mappa: luoghi visitati (nell'ordine di scoperta), luoghi solo sentiti nominare, luogo attuale, e `located`: i luoghi conosciuti che si possono disegnare (hanno coordinate e, se il luogo ha `requiresFlag`, il flag è impostato o il luogo è stato visitato) |
| `notesOf(story, state)` | Per lo zaino: gli appunti presi (oggetti di `story.notes`), nell'ordine in cui sono stati presi. Gli id che la storia non ha più (un salvataggio vecchio) vengono saltati |

Gli **appunti** seguono la stessa idea dei luoghi qui sotto: `NOTE = "appunto:"`, un flag per appunto, nessun campo nuovo nel salvataggio. In `explore` non moltiplicano le situazioni, perché nessuna condizione li guarda (non sono «variabili vive», vedi `liveSets`).

### I luoghi come flag

La mappa non ha uno stato suo: i luoghi conosciuti sono **flag normali** con un prefisso (`VISITED = "visitato:"`, `HEARD = "sentito:"`), aggiunti da `enterNode`. Scelta voluta:

- **niente modifiche al salvataggio**: il record di IndexedDB ha già `flags`, quindi non serve un campo nuovo né una nuova versione del database (vedi [Salvataggi](04-salvataggi-indexeddb.md));
- **l'ordine di scoperta è gratis**: `applyEffects` aggiunge i flag in coda, quindi l'array `flags` è già in ordine cronologico, ed è da lì che la mappa disegna il percorso;
- **validatore e grafo li vedono già**: l'esplorazione li tratta come gli altri flag. Siccome nel Capitolo 1 i luoghi stanno sul percorso obbligato, non aumentano le situazioni di gioco (sono sempre 621).

Regole sugli oggetti (funzioni interne `addItem` / `removeItem`):

- un oggetto **con** `quantity` è cumulabile: aggiungerlo di nuovo somma le quantità;
- un oggetto **senza** `quantity` è unico: aggiungerlo di nuovo non fa niente;
- togliere per id elimina l'oggetto; togliere `{ id, quantity }` decrementa e, arrivati a zero, lo elimina.

### Scelte disponibili

| Funzione | Cosa fa |
| -------- | ------- |
| `meetsConditions(obj, state)` | Verifica `requiresItem`, `hideIfItem`, `requiresFlag`, `hideIfFlag`, `minFlags` su una carta, un testo o un'ora del chiavistello (`isCardVisible` è lo stesso, col vecchio nome) |
| `countFlags(state, flags)` | Quanti di quei flag sono impostati (per `minFlags`) |
| `conditionsOf(obj)` | Le condizioni impostate, come `{ chiave: valore }` |
| `visibleCards(node, state)` | Le carte del nodo che il giocatore vede in quello stato |
| `visibleTexts(node, state)` | I paragrafi che il giocatore legge in quello stato, come stringhe (i testi condizionati filtrati) |
| `textOf(t)`, `isConditionalText(t)` | Il testo di un paragrafo (stringa o oggetto) e se ha condizioni |
| `findDiceRule(node, roll)` | La regola del dado il cui intervallo contiene il risultato |
| `nodeKind(node)` | La meccanica del nodo: `"end"`, `"cards"`, `"dice"`, `"pin"`, `"dial"`, `"astro"`, `"chapter"` (presentazione del capitolo: `chapter` + `nextNode`, un'uscita come «continua»), `"continue"` o `"none"` (nessuna uscita: errore) |

### Enigmi

PIN, chiavistello e orologio astronomico sono **enigmi**: un campo che li descrive (`PUZZLES` dice quale: `pin`, `dial`, `astroClock`), un `nextNode` per quando sono risolti e un `leave` facoltativo. Per il motore hanno tutti le stesse uscite; la parte di gioco vera e propria sta nei componenti, ma le regole che si possono verificare sono qui, così si testano senza browser:

| Funzione | Cosa fa |
| -------- | ------- |
| `dialSetting(dial, state)` | L'ora del pendolo (e quindi la risposta) per quello stato: la prima voce di `hours` le cui condizioni valgono |
| `astroStep(clock, done, ring, values)` | Dopo `done` passi giusti, il giocatore fissa `ring` su `values`: `"ok"`, `"solved"` (era l'ultimo) o `"wrong"` (disco o valore sbagliato) |

### Uscite: due punti di vista

| Funzione | Domanda a cui risponde | Chi la usa |
| -------- | ---------------------- | ---------- |
| `exits(node, state)` | Dove può andare il giocatore **adesso**, con questo inventario e questi flag? Restituisce `[{ to, state, label }]` con lo stato già aggiornato dagli effetti della scelta. È **derivata da `staticExits`**: filtra le uscite con `meetsConditions` e applica gli effetti della carta o della regola del dado | `explore` (validatore, grafo) |
| `staticExits(node)` | Quali uscite **esistono** nel nodo, ignorando le condizioni? Restituisce `[{ to, label, kind, conditions, source }]` | il grafo, per disegnare tutte le frecce |

Per il dado `exits` restituisce **tutte** le regole: ogni risultato è possibile. Per gli enigmi (PIN, chiavistello, orologio astronomico), l'uscita «risolto» più, se c'è, l'uscita `leave`. Un finale con `nextChapter` ha una sola uscita, verso il capitolo successivo (`kind: "chapter"`); `explore` lo registra tra i finali **e** prosegue da lì.

### Esplorare tutte le partite: `explore(story, maxStates = 50000)`

È il cuore del validatore e del grafo. Visita **ogni situazione di gioco raggiungibile**, dove una situazione è la combinazione *nodo + inventario + flag*. Due giocatori nello stesso nodo ma con inventari diversi sono in due situazioni diverse, perché possono vedere carte diverse.

```mermaid
flowchart TD
  A["stato iniziale: C1_01_risveglio + onEnter"] --> Q[coda]
  Q --> B{prendi una situazione}
  B -->|nodo finale| E[registra come finale]
  B -->|altrimenti| X["exits(nodo, stato)"]
  X -->|nessuna uscita| V[registra come vicolo cieco]
  X --> N["per ogni uscita: enterNode → nuova situazione"]
  N -->|già vista| B
  N -->|nuova| Q
```

Dettagli:

- **Chiave della situazione**: `stateKey(id, stato)` produce una stringa come `C1_13_pin_telefono|cellulare:1,fiammiferi:2|tadhg`. Oggetti e flag sono ordinati, così lo stesso insieme dà sempre la stessa chiave.
- **Solo ciò che conta ancora** (`liveSets`): nella chiave entrano solo i flag e gli oggetti che qualche condizione **di quel nodo o di un nodo raggiungibile da lì** controlla ancora. È l'analisi delle «variabili vive» dei compilatori, calcolata una volta sola all'inizio, risalendo il grafo finché non cambia più niente. Due giocatori in `C2_02_panchina_parchetto` che differiscono solo per `dipinto` o `ubriaco` (che nel Capitolo 2 nessuna scena controlla) sono la stessa situazione: da lì in poi vedono e possono fare esattamente le stesse cose. Lo stato memorizzato resta quello vero, completo. Senza questa regola, i 288 finali diversi del Capitolo 1 moltiplicavano tutte le situazioni del Capitolo 2: 1,5 milioni di situazioni e 24 secondi, contro le 26.000 (mezzo secondo) di oggi.
- **Ricerca in ampiezza (BFS)**: si esplora prima tutto ciò che dista un passo, poi due, e così via. Di conseguenza, la prima volta che si incontra un nodo ci si è arrivati con il **percorso più breve**. Il grafo usa proprio quella situazione per «Gioca da qui».
- La coda è un array letto con un indice (`head`) invece di `shift()`, che su array lunghi costa O(n) a ogni chiamata.
- **Limite**: oltre `maxStates` situazioni l'esplorazione si ferma e segnala `truncated: true`. Con i Capitoli 1 e 2 la storia ha 78 nodi e circa 26.000 situazioni. Prima di `liveSets` il Capitolo 1 da solo aveva 35 nodi e 1183 situazioni. Le situazioni crescono molto più in fretta dei nodi: aggiungendo 6 nodi e 3 flag facoltativi (`dipinto`, `mano_ferita`, `zohar`) si era passati da 136 a 621, perché ogni flag che si può avere o non avere moltiplica le combinazioni possibili nei nodi successivi; il totem della biblioteca, con i suoi esiti, le ha quasi raddoppiate. Il limite serve per storie future con molti flag e oggetti cumulabili.

Restituisce:

| Campo | Contenuto |
| ----- | --------- |
| `states` | `Map<chiave, { id, state, parent, via }>`: `parent` e `via` (la scelta fatta) permettono di ricostruire il percorso |
| `edges` | `Map<chiave, chiavi[]>`: il grafo delle situazioni |
| `endKeys` | situazioni su un nodo finale |
| `deadEnds` | situazioni senza nessuna scelta disponibile |
| `truncated` | `true` se si è raggiunto il limite |

## Come il validatore usa `explore`

`scripts/validate-story.js` fa due passate.

1. **Controlli statici**, nodo per nodo: id, testi (stringhe o testi condizionati ben formati), tema esistente, una sola meccanica, carte con `textCard`, immagini esistenti in `public/`, dadi che coprono 1–6 senza sovrapposizioni, PIN numerico, uscite verso nodi esistenti, luoghi della mappa esistenti. Le condizioni di carte e testi devono usare oggetti che qualche nodo dà davvero (errore) e flag che qualche nodo imposta (avviso; i flag dei luoghi `visitato:`/`sentito:` contano come impostati).
2. **Esplorazione** con `explore`, poi:
   - **vicoli ciechi**: le `deadEnds`;
   - **trappole**: situazioni da cui non si raggiunge più nessun finale. Si trovano al contrario: si parte dai finali e si risale il grafo delle situazioni (`edges` invertito); quello che non si raggiunge risalendo è una trappola. Per ciascuna si riporta solo la prima situazione (quella il cui genitore poteva ancora finire), con il percorso per arrivarci;
   - **nodi senza testo**: una situazione in cui i testi condizionati di un nodo sono tutti nascosti;
   - **nodi irraggiungibili**: nodi che nessuna situazione visita (avviso).

Esce con codice 1 se ci sono errori, così può bloccare una pipeline di pubblicazione.

## Come il gioco usa il motore

- `App`: `buildStory` all'avvio.
- `GameScreen`:
  - `enterNode` a ogni cambio di nodo e per la partita nuova;
  - `nodeKind` per decidere cosa mostrare;
  - `visibleCards` per il ventaglio;
  - `findDiceRule` + `applyEffects` dopo il lancio;
  - `applyEffects` alla scelta di una carta.

## Estendere il motore

Per aggiungere una nuova meccanica (per esempio una «parola d'ordine» da digitare):

1. `nodeKind`: riconoscere il nuovo campo;
2. `staticExits`: elencarne le uscite (con `kind`, `conditions`, `source`) e aggiungere il `kind` a `PATH_LABEL`; `exits` le ricava da sé;
3. `scripts/validate-story.js`: eventuali controlli statici sul nuovo campo (le destinazioni le controlla già);
4. un componente in `src/components/` e il suo ramo in `GameScreen`;
5. nel grafo cadrà automaticamente nella categoria «interazione speciale».

Le uscite di una meccanica si descrivono **in un posto solo**, `staticExits`: `exits` ne deriva, e il validatore la usa per controllare che le destinazioni esistano. Per una meccanica nuova bastano quindi i passi 1–2 in `engine.js` (più eventuali controlli specifici nel validatore), il componente e un test in `tests/engine.test.js`.
