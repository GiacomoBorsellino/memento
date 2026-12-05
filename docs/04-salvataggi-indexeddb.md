# 4. Salvataggi con IndexedDB: `src/db.js`

Questo capitolo spiega `db.js` riga per riga, perché IndexedDB è una API poco intuitiva la prima volta: è asincrona, basata su eventi e con un sistema di versioni tutto suo.

## Perché IndexedDB e non `localStorage`

| | `localStorage` | IndexedDB |
| - | -------------- | --------- |
| API | sincrona: blocca la pagina mentre legge o scrive | asincrona |
| Dati | solo stringhe (serve `JSON.stringify`) | oggetti, array, date, `Blob`: tutto ciò che si può clonare con lo *structured clone* |
| Spazio | circa 5 MB | molto di più (una quota del disco) |
| Scritture | nessuna garanzia di atomicità | **transazioni**: o va tutto a buon fine o niente |
| Schema | nessuno | versioni e migrazioni |

Per una PWA o un'app Capacitor, IndexedDB è lo standard per i dati offline.

## I concetti, in breve

```
origine (es. https://mementotest.netlify.app)
└── database "memento-db" (versione 3)
    ├── object store "saves" (keyPath: "slot")      ≈ una tabella
    │   ├── record { slot: "autosave", nodeId: "C1_13_pin_telefono", inventory: [...], flags: [...], timestamp }
    │   └── record { slot: "slot-1", ... }  (slot manuali: "slot-1", "slot-2", "slot-3")
    └── object store "settings" (nessuna keyPath)
        └── chiave "utente" → { volume: 70, sfx: true, textSpeed: 1, hints: true }
```

- **Database**: ha un nome e un **numero di versione** intero. Ogni origine (protocollo + dominio + porta) ha i suoi database: `localhost:5173` (dev), `localhost:4173` (preview) e il sito Netlify hanno salvataggi separati.
- **Object store**: un contenitore di record, simile a una tabella. Lo si crea solo durante un aggiornamento di versione.
- **keyPath**: il campo del record che fa da chiave primaria. Qui è `slot`: scrivere un record con uno `slot` già esistente lo **sostituisce** (`put` = inserisci o aggiorna).
- **Transazione**: ogni lettura o scrittura avviene dentro una transazione, `readonly` o `readwrite`. Quando non ha più richieste in sospeso, la transazione si chiude da sola (*auto-commit*).
- **Richiesta** (`IDBRequest`): ogni operazione restituisce subito una richiesta; il risultato arriva dopo, con gli eventi `success` / `error`.

Siccome tutto è a eventi, `db.js` avvolge ogni operazione in una `Promise`: il resto dell'app usa semplicemente `await`.

## Lo schema di Memento

| Versione | Record | Note |
| -------- | ------ | ---- |
| v1 | `saves`: `{ slot, nodeIdx: number, inventory, timestamp }` | il nodo era la posizione nell'array della vecchia storia demo |
| v2 | `saves`: `{ slot, nodeId: string, inventory, flags: string[], timestamp }` | nodi indirizzati per id (`"C1_01_risveglio"`), aggiunti i flag |
| **v3** | + `settings`: `{ volume, sfx, textSpeed }` sotto la chiave `"utente"` | impostazioni salvate (29/11/2026) |

Nello store `saves` ci sono l'`"autosave"`, scritto a ogni cambio di scena, e fino a tre **slot manuali** (`"slot-1"`…`"slot-3"`). Gli slot non hanno richiesto una nuova versione: sono semplicemente altri record nello stesso store, con un nome di slot diverso. **Una nuova versione serve solo quando cambia la struttura** (store, indici), non quando si aggiungono record o campi.

Un esempio è il campo `hints` (impostazione «Suggerimenti negli enigmi», 6/12/2026). Il record delle impostazioni è un oggetto qualsiasi salvato sotto la chiave `"utente"`: IndexedDB non ha colonne da dichiarare, quindi aggiungere un campo non tocca lo schema e il database resta alla **v3**. Chi ha già un record salvato prima di quel giorno non ha `hints`. È `App.jsx` a gestirlo, perché unisce il record letto ai valori predefiniti (`{ ...DEFAULT_SETTINGS, ...saved }`): il campo mancante prende `hints: true`, e al primo «Salva» il record viene riscritto completo. Sarebbe servita una nuova versione solo per cercare le impostazioni per `hints` con un **indice**, cosa che qui non ha senso, perché il record è uno solo.

## `openDB()`: aprire (e aggiornare) il database

```js
let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;          // ①
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);   // ②
    req.onupgradeneeded = (e) => { ... };              // ③
    req.onsuccess = () => { ... resolve(db) };         // ④
    req.onerror = () => { dbPromise = null; reject(req.error) };  // ⑤
    req.onblocked = () => console.warn(...);           // ⑥
  });
  return dbPromise;
}
```

1. **Una connessione condivisa.** La prima chiamata apre il database; le successive riusano la stessa `Promise`. Aprire una connessione a ogni salvataggio sarebbe uno spreco e, soprattutto, le connessioni lasciate aperte **bloccano** i futuri aggiornamenti di versione (la v1 del codice aveva proprio questo difetto).
2. `indexedDB.open(nome, versione)` chiede il database in quella versione.
3. **`onupgradeneeded`** scatta solo se il database sul disco è più vecchio di `DB_VERSION`, o non esiste. È **l'unico momento in cui si può cambiare lo schema** (creare o eliminare store e indici). Gira dentro una transazione speciale di tipo `versionchange`, disponibile come `req.transaction`.
4. **`onsuccess`**: il database è pronto. Qui si registra `db.onversionchange`: se un'altra scheda apre una versione più nuova, questa scheda chiude la sua connessione (e azzera `dbPromise`, così la prossima chiamata riapre) invece di bloccare l'aggiornamento.
5. **`onerror`**: si azzera `dbPromise`, così un errore temporaneo non resta «memorizzato» per sempre e la chiamata successiva riprova.
6. **`onblocked`**: l'aggiornamento è fermo perché un'altra scheda tiene aperta una versione vecchia e non la chiude. Si avvisa in console.

### La migrazione

```js
req.onupgradeneeded = (e) => {
  const db = req.result;
  const oldVersion = e.oldVersion;          // 0 = database nuovo

  if (oldVersion < 1) {
    db.createObjectStore(STORE, { keyPath: "slot" });
  }

  if (oldVersion >= 1 && oldVersion < 2) {
    const store = req.transaction.objectStore(STORE);
    store.openCursor().onsuccess = (ev) => {
      const cursor = ev.target.result;
      if (!cursor) return;                   // finito
      if (typeof cursor.value.nodeIdx === "number") cursor.delete();
      cursor.continue();
    };
  }
};
```

Lo schema a gradini `if (oldVersion < N)` è il modo classico di scrivere le migrazioni: un utente nuovo (versione 0) esegue tutti i passi, uno che arriva dalla v1 esegue solo quelli che gli mancano. I passi non si riscrivono mai: se ne aggiungono di nuovi.

Il passo v1 → v2 usa un **cursore**, cioè un iteratore sui record dello store: `cursor.value` è il record corrente, `cursor.delete()` lo elimina, `cursor.continue()` passa al successivo (e fa scattare di nuovo `onsuccess`). I salvataggi v1 puntavano a posizioni nella storia demo, che non esiste più: non c'è niente di sensato a cui collegarli, quindi vengono eliminati. Se la storia fosse rimasta la stessa, qui si sarebbe riscritto ogni record (`record.nodeId = vecchiIds[record.nodeIdx]; cursor.update(record)`).

## `withStore()`: una transazione per operazione

```js
async function withStore(mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror    = () => reject(tx.error);
    tx.onabort    = () => reject(tx.error);
  });
}
```

Il dettaglio importante: la `Promise` si risolve su **`tx.oncomplete`**, non sul `success` della richiesta. Una richiesta riuscita non significa ancora dati scritti su disco: la transazione potrebbe fallire dopo (per esempio per quota esaurita). Aspettando il completamento della transazione, quando `await saveGame(...)` ritorna il salvataggio è davvero durevole.

> **Insidia classica.** Dentro una transazione non si può fare `await` di qualcosa che non sia IndexedDB (un `fetch`, un `setTimeout`): appena la transazione resta senza richieste in sospeso si chiude da sola, e la richiesta successiva fallisce con `TransactionInactiveError`. Per questo `withStore` fa tutto il lavoro in modo sincrono dentro `fn`.

## L'API pubblica

| Funzione | Operazione IndexedDB | Usata da |
| -------- | -------------------- | -------- |
| `saveGame(slot, { nodeId, inventory, flags })` | `put` su `saves` in `readwrite`, aggiunge `timestamp: Date.now()` | `GameScreen` a ogni cambio di nodo, al riavvio e al caricamento; `SavesPanel` per gli slot; il grafo per «Gioca da qui» |
| `loadGame(slot)` | `get` su `saves` in `readonly`; `null` se non esiste | `App`, ogni volta che si torna al menu |
| `listSaves()` | `getAll` su `saves`, ordinati dal più recente | `SavesPanel`; `App` per sapere se mostrare «Carica partita» |
| `deleteSave(slot)` | `delete` su `saves` | `App` su «Nuova partita» (solo `"autosave"`); `SavesPanel` (✕ su uno slot) |
| `clearAllSaves()` | `clear` su `saves` | nessuno (cancellerebbe anche gli slot manuali) |
| `saveSettings(settings)` | `put(settings, "utente")` su `settings` | `App`, quando premi «Salva» nelle impostazioni |
| `loadSettings()` | `get("utente")` su `settings`; `null` al primo avvio | `App`, all'avvio |

`withStore(storeName, mode, fn)` riceve il nome dello store da usare: dalla v3 gli store sono due.

I dati salvati passano per lo *structured clone*: inventario e flag sono oggetti e array semplici, quindi nessun problema; funzioni o istanze di classi non si potrebbero salvare.

## Il ciclo di vita di un salvataggio

```mermaid
sequenceDiagram
  participant G as GameScreen
  participant A as App
  participant D as db.js
  participant I as IndexedDB
  G->>D: saveGame("autosave", stato) a ogni nodo
  D->>I: transazione readwrite → put
  I-->>D: complete
  Note over G,A: il giocatore torna al menu
  A->>D: loadGame("autosave")
  D->>I: transazione readonly → get
  I-->>A: record (o null)
  A->>A: «Continua» se il nodo esiste ed è diverso dall'inizio
  A->>G: initialNodeId + initialState dal record
```

Gli errori non bloccano mai il gioco: `GameScreen` scrive in console (`.catch(console.error)`), `App` tratta un errore di lettura come «nessun salvataggio».

## Guardare i dati nel browser

Chrome / Edge: **DevTools → Application → Storage → IndexedDB → memento-db → saves**. Si vedono i record, si possono cancellare singolarmente o eliminare l'intero database (utile per provare la migrazione da zero). Firefox: **Strumenti di sviluppo → Archiviazione → Indexed DB**.

## La v3: le impostazioni

Volume, effetti e velocità del testo prima si perdevano ricaricando la pagina. Per salvarli serviva un secondo store, quindi una nuova versione del database:

```js
const DB_VERSION = 3;
const SETTINGS = "settings";

req.onupgradeneeded = (e) => {
  // ...passi v1 e v2 invariati...

  // v2 → v3: store per le impostazioni. Nessuna keyPath ("chiave fuori linea"):
  // c'è un solo record, quindi la chiave si passa a mano a put/get.
  if (e.oldVersion < 3) {
    db.createObjectStore(SETTINGS);
  }
};

export const saveSettings = (settings) =>
  withStore(SETTINGS, "readwrite", (s) => s.put(settings, "utente"));

export const loadSettings = async () =>
  (await withStore(SETTINGS, "readonly", (s) => s.get("utente"))) ?? null;
```

Due modi di dare la chiave a un record:

- **keyPath** (store `saves`): la chiave sta *dentro* il record (`record.slot`), e `put(record)` la legge da lì;
- **chiave fuori linea** (store `settings`): il record non contiene la chiave, la si passa come secondo argomento, `put(valore, "utente")`. Comodo per un unico oggetto di configurazione.

In `App` le impostazioni si leggono all'avvio, unite a `DEFAULT_SETTINGS` (così un campo aggiunto in futuro ha sempre un valore), e si salvano quando premi «Salva». Due dettagli:

- **i salvataggi esistenti restano**: il passo v3 aggiunge solo uno store, non tocca `saves`. È verificato: un database v2 con un autosave, aperto dal codice nuovo, passa alla v3 e «Continua» c'è ancora;
- **le schede aperte**: chi ha il gioco aperto in un'altra scheda con il codice vecchio tiene una connessione v2. Grazie a `onversionchange` quella scheda la chiude e l'aggiornamento procede.

## Gli slot manuali

Tre slot (`"slot-1"`…`"slot-3"`) nel pannello `SavesPanel`, che si apre dal menu laterale in partita («Salva / carica») e dal menu iniziale («Carica partita», solo caricamento):

- **salva** lo stato con cui sei entrato nella scena, come l'autosave: caricandolo, la scena riparte dall'inizio;
- **sovrascrivere** uno slot pieno chiede un secondo clic («Conferma»);
- **caricare** porta alla scena salvata e aggiorna anche l'autosave, così «Continua» riparte da lì;
- uno slot che punta a una scena **non più presente** nella storia resta visibile ma non si carica.

«Nuova partita» ora chiama `deleteSave("autosave")` invece di `clearAllSaves()`: gli slot manuali sopravvivono.
