# 5. Interfaccia

Tutti i componenti stanno in `src/components/`, ciascuno nella sua cartella con `Nome.jsx` e `Nome.css`.

## `App.jsx`: il regista

- carica `story.json` e lo indicizza con `buildStory`;
- tiene la schermata corrente (`menu`, `settings`, `credits`, `game`, `game-continue`), le impostazioni e il tema dello sfondo;
- rilegge l'autosave a ogni ritorno al menu e decide se mostrare «Continua»;
- su «Nuova partita» cancella i salvataggi; su «Continua» passa a `GameScreen` nodo e stato salvati;
- inoltra le impostazioni al modulo audio (`setAudioSettings`).

Se `story.json` non si carica, al posto del gioco compare il messaggio d'errore.

## `GameScreen`: il loop di gioco

Il componente più ricco. Per ogni nodo:

1. **Testi**: si scelgono all'arrivo nel nodo (i testi condizionati con lo stato di quel momento, in `nodeTexts`) e compaiono uno alla volta. Il primo dopo 700 ms, i successivi dopo 2,2 / 1,5 / 0,9 s (velocità Lento / Normale / Veloce). Il paragrafo più recente è chiaro, quelli precedenti si scuriscono; il primo ha un **capolettera** in carattere gotico.
2. **Scelte**: 500 ms dopo l'ultimo testo, con un accordo, compare la meccanica del nodo: `CardFan`, `Dice`, `PinPad`, `DialLock`, `AstroClock`, un pulsante «Continua» o la scritta di fine capitolo.
3. **Transizione**: dissolvenza di 700 ms, poi il nodo nuovo (vedi [Architettura](01-architettura.md#una-partita-passo-per-passo)).

Altri compiti:

- **tema**: quando cambia il tema del nodo, avvisa `App` (sfondo) e chiama `playMusic`;
- **scorrimento**: su schermi piccoli testi e scelte superano l'altezza dello schermo; la schermata scorre e segue automaticamente l'ultimo elemento comparso (`scrollTo` con `behavior: "smooth"`);
- **menu laterale** (pulsante in alto a destra) e **inventario** (pulsante in basso a destra);
- **indicatore del nodo** in basso a sinistra (`§C1_13_pin_telefono`), utile per orientarsi durante i test;
- **riavvio del capitolo** dal menu laterale: azzera stato, interfaccia e autosave.

Piccoli componenti interni: `EndCard` (fine capitolo: «Procedi» se la storia prosegue, altrimenti «Menu Principale»), `Clue` (riquadro «Indizio» dopo un dado), `ContinueBtn`.

### `NodeImage`: l'immagine della scena

`NodeImageOverlay` (immagine su velo scuro, `role="dialog"`, si chiude con tocco, clic o Esc) e `NodeImageThumb` (miniatura sotto il paragrafo, la riapre). `GameScreen` tiene `imageState` (`none` → `open` → `seen`, azzerato a ogni nodo; una sola immagine per nodo): quando il paragrafo `after` è comparso aspetta `IMAGE_PAUSE_MS` (1,6 s) e apre l'immagine; nel frattempo e finché è aperta la comparsa dei testi è sospesa. L'immagine si scarica all'ingresso nel nodo, così è pronta. Attenzione alle chiavi: la sovraimpressione sta accanto al contenitore dei testi, che ha `key={key}` numerica; se le si dà una chiave, non deve essere un numero (con due chiavi uguali React duplicava i paragrafi): oggi è `"node-image"`. Con «riduci movimento» solo dissolvenza.

### `ChapterTitle`: la presentazione del capitolo

Sui nodi con `chapter` prende il posto di testi e scelte: «Capitolo N» in gotico oro (0,3 s), il sottotitolo in corsivo tra virgolette (1,5 s), la carta in dissolvenza (2,7 s), infine il pulsante «Inizia ›» (4,4 s; prima è nascosto con `visibility`, così non si clicca alla cieca). Cambia solo l'opacità, quindi va bene anche con «riduci movimento». I tempi sono in `ChapterTitle.css`.

## Le meccaniche

### `CardFan`: il ventaglio di carte

Le carte sono disposte a ventaglio: l'angolo dipende dalla posizione e dal numero di carte, e quelle ai lati scendono un po' (calcolato a runtime, quindi applicato come stile inline). Riceve solo le carte già filtrate dal motore.

| | Desktop | Telefono / tablet (`hover: none`) |
| - | ------- | --------------------------------- |
| Anteprima | passando il mouse: la carta si alza e mostra nome ed `effectCard` | primo tocco: la carta si alza e compare il pulsante «Scegli» |
| Scelta | clic | «Scegli»; un tocco sullo sfondo chiude l'anteprima |

**Molte carte** (5 o più, per esempio lo snodo del Capitolo 2, la panchina del parchetto, con una carta per ogni luogo conosciuto): il ventaglio diventa una **mano**. Le carte ruotano meno (8° invece di 26°) e si distanziano di lato (`--fan-step`: 68 px, 28 px su telefono); le carte di solo testo hanno il titolo in alto a sinistra, la parte che la carta successiva non copre. Fino a 4 carte non cambia niente.

Si ascolta solo `onClick` e non `onTouchEnd`: sui touchscreen il browser genera comunque un clic dopo il tocco, e gestirli entrambi selezionerebbe la carta due volte. Una carta con `cardPath` mostra l'immagine; senza, una faccia disegnata in CSS con il nome tra due ornamenti.

**Tastiera e lettori di schermo**: ogni carta ha `role="button"`, `tabIndex` e un `aria-label` («nome: sottotitolo»). Con Tab si passa da una carta all'altra (il focus fa da anteprima, come il mouse, con un contorno dorato), con Invio o Spazio si sceglie.

### `Dice`: il dado

Un d6 con i puntini in una griglia 3×3. Al lancio la faccia cambia 14 volte, sempre più lentamente (da 40 a 110 ms per faccia), poi si ferma sul risultato, che viene mostrato («Il fato ha parlato: 4»); dopo 1,4 s il risultato passa a `GameScreen`.

- Si lancia **una volta sola** per nodo: un ref, aggiornato subito, blocca un secondo lancio anche se dado e pulsante vengono cliccati nello stesso istante.
- L'unico timer in sospeso (animazione o attesa del risultato) sta in un ref ed è **cancellato allo smontaggio**: se il giocatore riavvia il capitolo o torna al menu mentre il dado gira, il risultato non arriva più a una partita che non lo aspetta.

### `PinPad`: il tastierino

Il blocco schermo di un telefono: pallini, messaggio, tastiera 3×4 con cancella, e facoltativamente il pulsante per andarsene (`leave`).

- Funziona anche con la **tastiera fisica** (cifre e Backspace).
- Errore: vibrazione (dove supportata), suono, pallini svuotati dopo 650 ms. Dopo `hintAfter` errori il messaggio diventa il suggerimento (se l'impostazione «Suggerimenti negli enigmi» è attiva).

**Suggerimenti nei tre enigmi** (PIN, chiavistello, orologio astronomico): la regola è una sola, `hintFor(hints, errori, hintAfter)` in `engine.js`. Non c'è nessun suggerimento prima dell'errore numero `hintAfter` (3 per il PIN, 2 per gli altri): fino ad allora compare solo il messaggio d'errore. Poi ne compare uno per errore e l'ultimo si ripete. `GameScreen` passa `showHints` (da `settings.hints`): con i suggerimenti spenti resta sempre il solo messaggio d'errore.
- **Un ref come fonte di verità.** Le cifre inserite stanno sia nello stato React (per disegnare) sia in `inputRef` (per decidere). Il motivo: React applica gli aggiornamenti di stato più tardi, quindi due tasti premuti nello stesso istante (digitazione veloce, ripetizione del tasto, test automatici) leggerebbero entrambi il valore vecchio. Il ref è aggiornato subito.
- Allo stesso modo il listener della tastiera viene registrato una volta sola e chiama sempre la versione più recente di `press` tramite `pressRef`.

### `DialLock`: il chiavistello della sagrestia

Una piastra d'ottone con la finestrella del numero e due manopole (‹ ›, il quadrante gira in tondo), il pulsante «Gira la maniglia» e, accanto, l'orologio a pendolo con la sua didascalia. L'ora del pendolo si sceglie una volta sola, con lo stato d'arrivo (`dialSetting`). Errore: tonfo, piastra che trema, numero rosso e la riflessione del protagonista; riuscita: chiavistello che si ritira e, dopo 1,5 s, il nodo successivo. Come nel `PinPad`, lo stato «in corso» sta in un ref, così due clic nello stesso istante non provano due volte.

### `AstroClock`: l'orologio astronomico

Quattro riquadri (due colonne anche su telefono), uno per disco: nome in gotico, disegno, rotelle con ‹ › e la leva «Fissa». Il disco fissato si illumina d'oro e si blocca; un errore fa tremare tutto, sblocca tutti i dischi (che restano però sui valori impostati) e mostra il suggerimento successivo. La verifica di ogni passo è `astroStep` del motore.

I disegni sono in `MechanismFaces/`: piccoli SVG disegnati in codice (`ClockFace`, `SunArc`, `MoonPhase`, `ZodiacSign`), usati anche per il pendolo del chiavistello. Con le sole lancette 06:45 e 18:45 sarebbero identiche: per questo `ClockFace` ha in alto una **finestrella giorno/notte**, come gli orologi antichi (sole dalle 6:00 alle 17:59, luna con una stella dalle 18:00), e nell'orologio astronomico sotto il quadrante è scritta la parte del giorno («di mattina», «del pomeriggio», «di sera», «di notte»; `dayPeriod.js`). La luna è disegnata come la si vede dall'emisfero nord (crescente illuminata a destra): un semicerchio per il bordo illuminato più un'ellisse per il terminatore. I simboli zodiacali hanno il selettore di variante `U+FE0E`, perché il sistema li mostri come caratteri e non come emoji colorate.

Suoni (in `audio.js`): `sfxTick` (una tacca della rotella), `sfxLatch` (lo scatto), `sfxThud` (il tonfo), `sfxUnlock` (il meccanismo che si apre).

## Inventario e appunti: `InventoryModal`

Un pulsante con lo zaino 🎒 e un contatore degli oggetti. Apre un pannello a tutto schermo con due schede (`role="tablist"`): **Inventario** e **Appunti**, ognuna con il proprio numero accanto.

- **Inventario**: un **carosello** a scorrimento orizzontale (CSS *scroll-snap*: lo scorrimento si ferma sempre su una scheda). Ogni scheda mostra immagine o icona, nome, quantità (se maggiore di 1) e descrizione. I pallini sotto il carosello seguono lo scorrimento e permettono di saltare a un oggetto: la scheda attiva è quella il cui centro è più vicino al centro del carosello, misurata sulle schede vere (`offsetLeft`), non calcolata da `scrollLeft / 260`, che dipende dal margine laterale. Il margine `calc(50% - 130px)` è in percentuale della larghezza del pannello: per questo il pannello è largo al massimo 500 px come il carosello (con il pannello a tutto schermo, su computer i pallini andavano avanti di uno).
- **Appunti**: gli appunti presi (`notesOf` del motore), **il più recente in alto**: titolo in gotico, provenienza in corsivo, testo. L'elenco scorre in verticale.
- **Appunti nuovi**: quando una scena fa prendere un appunto, sul pulsante compare un puntino dorato (in alto a sinistra; a destra c'è il contatore). Alla prima apertura il pannello si apre direttamente sugli appunti, con il fruscio di `sfxPageTurn`, e quelli nuovi hanno l'etichetta «nuovo». Come per la mappa, «già visto» vive solo in memoria; gli appunti già presenti quando la partita viene caricata contano come già letti.

Si chiude con ✕, con un clic fuori o con Esc.

## La mappa: `TownMap`

Un pulsante 🗺️ a sinistra dello zaino apre la mappa di Arklow a tutto schermo. Un puntino dorato sul pulsante segnala che c'è un luogo nuovo da vedere.

- **La carta** (`ArklowBase.jsx`) è un SVG disegnato in codice nello stile di una carta antica color seppia: carta macchiata e bruciata ai bordi, il fiume Avoca che sfocia nel mare d'Irlanda, il ponte, Main Street, Bridge Street, Collin Street e Griffith Street, Ferrybank a nord, il porto, Arklow Rock, rosa dei venti. Il **cartiglio con il nome** in gotico (`ArklowTitle`, nello stesso file) è disegnato da `TownMap` **sopra la nebbia**: il nome della città si legge sempre. È **ispirata** ad Arklow ma stilizzata, non in scala. Con `map.image` in `story.json` si sostituisce con un disegno.
- **Sopra la carta**, un SVG con lo stesso sistema di coordinate:
  - una **nebbia** scura (rumore `feTurbulence`) copre ciò che il protagonista non ricorda; una maschera la apre attorno ai luoghi visitati e la dirada attorno a quelli solo sentiti;
  - luoghi **visitati**: punto a inchiostro e nome;
  - luoghi **sentiti nominare**: cerchio a matita tratteggiato con «?» (solo se se ne conosce la posizione: un luogo con `requiresFlag` resta nell'elenco finché il flag non c'è, e quando compare sulla carta riaccende il puntino «novità»);
  - **percorso**: linea rossa tratteggiata nell'ordine di scoperta, che passa anche per i tratti di strada degli intermezzi (luoghi `transit`: diradano la nebbia lungo il cammino, ma non hanno nome né voce nell'elenco);
  - **sei qui**: anello rosso che pulsa.
- **Animazione**: i luoghi scoperti dall'ultima apertura «si inchiostrano» (la nebbia si apre e il nome compare). Con «riduci movimento» le animazioni sono spente.
- **Elenco** sotto la mappa: luoghi visitati e sentiti nominare, con le note (anche quelli senza coordinate).
- **Cornice**: bordino dorato (`#c8a84b`, lo stesso oro del gioco) e angoli arrotondati.
- **Sempre dentro lo schermo**: la carta è larga quanto possibile ma mai più della finestra (meno il margine) né più alta dello spazio sotto il titolo (`width: min(100%, 1000px, (100dvh − 150px) × 1,43)`, perché la carta è 10:7). Su telefono resta a 16 px dai bordi.
- Si chiude con ✕, Esc o un clic fuori; apre con il fruscio di `sfxPageTurn`.

## Le altre schermate

| Componente | Contenuto |
| ---------- | --------- |
| `Intro` | All'avvio: il labirinto di Dedalo's Games (`public/assets/logo.png`) che ruota piano al suo posto, il nome che compare con le lettere che si stringono; poi i cinque arcani impilati che si aprono a ventaglio in ordine di numero (II, III, V, VI, VII), con la scritta «Presenta» che compare sotto, e un velo nero che si alza sul menu. Circa 7,4 s (`LOGO_MS` + `CARDS_MS`); si salta con un clic, un tasto o «Salta ›». Muta di proposito: il browser blocca l'audio fino al primo gesto. Con «riduci movimento» solo dissolvenze. `?nointro` nell'indirizzo la salta (lo usano il grafo e i test nel browser) |
| `TitleScreen` | «MEMENTO» in gotico, sottotitolo «I DIAVOLI DI ARKLOW», voci del menu che compaiono una dopo l'altra |
| `SettingsScreen` | volume della musica (0–100), effetti sonori sì/no, velocità del testo, suggerimenti negli enigmi sì/no. «Salva» le passa ad `App`; «Annulla» le scarta |
| `CreditsScreen` | autori, tecnologie, font |
| `SideMenu` | pannello laterale in partita: «Salva / carica», «Riavvia capitolo», «Menu principale» |
| `SavesPanel` | tre slot di salvataggio manuali: salva (con conferma per sovrascrivere), carica, elimina. Dal menu iniziale («Carica partita») solo caricamento. Dettagli in [IndexedDB](04-salvataggi-indexeddb.md#gli-slot-manuali) |

## Lo sfondo: `Background`

Un `<canvas>` a tutto schermo, sempre montato, ridisegnato a ogni frame (`requestAnimationFrame`):

1. sfumatura verticale con i tre colori del tema (`sky`, `fog`, `mist`);
2. vignettatura scura ai bordi;
3. 60 «banchi di nebbia» che salgono lentamente e respirano; con `haze` (tema `fog`) sono fino a 3,5 volte più densi. Ogni banco è lo stesso «timbro» (un gradiente radiale disegnato una volta su un canvas fuori schermo e ridisegnato solo quando cambia il colore), copiato con `drawImage` e `globalAlpha`: niente gradienti nuovi a ogni frame;
4. una fascia di foschia in basso che pulsa;
5. **pioggia**, solo per i temi con `rain` (oggi `street`): strisce oblique disegnate tutte in un unico percorso e un solo `stroke()`, quindi costano quasi come una linea sola. Su touch le gocce sono la metà.

Al cambio di tema i colori (e l'intensità della pioggia) passano dal vecchio al nuovo in circa due secondi. Se il tema cambia a metà transizione, la nuova parte dai colori **attualmente** sullo schermo, non da quelli del tema precedente: niente salti.

I colori stanno in `themes.js`, separati dal componente perché il validatore li importa in Node e perché React Fast Refresh vuole file che esportino solo componenti.

## Stile e identità visiva

- **Palette**: fondo quasi nero caldo (`#080604`), testo pergamena (`#e8dfc8`), ottone per i dettagli (`#a89870`), oro per indizi e capolettera (`#c8a84b`).
- **Caratteri**: Georgia per i testi; *Elementary Gothic Bookhand* (Bill Roach, licenza SIL OFL, in `src/assets/fonts/` con la licenza accanto) per titoli, titoli dei pannelli, fine capitolo e capolettera, tramite la variabile CSS `--font-title`. Il gotico è usato solo dove si legge bene: nei paragrafi stancherebbe.
- **Grana di carta**: `.app::after` copre tutto con un disturbo generato da un filtro SVG (`feTurbulence`) in un data URI. È statica e senza `mix-blend-mode`, quindi non costa niente a ogni frame.
- **Animazioni**: comparsa dal basso (`mFadeUp`) per testi e scelte, dissolvenze tra nodi.

## Telefoni e tablet

- Con `(max-width: 480px)` o `(max-height: 640px)` testi più piccoli e spaziature ridotte.
- La schermata di gioco scorre, con scorrimento automatico verso l'ultimo elemento.
- Il titolo «MEMENTO» usa `font-size: clamp(34px, 10.5vw, 120px)`: il gotico è largo (circa 8 em per la parola intera) e deve stare in uno schermo da 360 px.
- I dispositivi senza hover (`(hover: none)`) hanno il ventaglio a tocco + conferma, metà gocce di pioggia e la musica in modalità leggera (vedi [Audio](06-audio.md)).
- Sfondo più leggero sui touch: metà banchi di nebbia e metà gocce, ridisegno a 30 fotogrammi al secondo (i movimenti sono raddoppiati, quindi la velocità apparente resta la stessa). Con «riduci movimento» nebbia e pioggia restano ferme.
- Il controllo «touch» e «riduci movimento» sta in un solo posto: `src/device.js`.
- Testato in emulazione a 360×640 e 390×844; da verificare su telefoni reali.
