# Grafo del Capitolo 1 — Dall'hotel al cliffhanger su Glen

> **Id dei nodi (6/12/2026)** — In questo file, e in `appunti_memento.docx`, i nodi hanno ancora gli **id vecchi** (`S01`, `S04B`, `S2_TRISH_DOLCE`…). Nel gioco ora seguono la regola `C<capitolo>_<numero>_<testo>` (es. `C1_07_dipinto_moonshine`): la tabella di corrispondenza è **in fondo al file**.

> **Nota (19/11/2026)** — Questa è la bozza di lavoro. La versione giocabile, con i testi rivisti, è in `public/story.json` (controllala con `npm run validate`). Modifiche rispetto alla bozza:
>
> - **S02**: vedi la stanza e il cellulare, con solo l'anteprima della notifica di Ellyn; il messaggio completo arriva in **S09**, dopo il PIN.
> - **S03** (obbligatorio): frughi nella giacca e trovi fiammiferi ×2 (Maisie Kelly, Bridge Street 13), ritaglio e tessera di Dunn, così in hall hai l'indirizzo del pub. Scelta: **S03B** (leggi il ritaglio) oppure scendi subito in **S04**.
> - **Ritaglio**: non dice più l'anno di fondazione. Riporta «Arklow Town, settantacinque anni di passione», Wicklow People, maggio 2023: il **PIN 1948** va ricavato (2023 − 75). Dopo 3 errori arriva un suggerimento che non dà la cifra.
> - **S06 → S07**: dopo la rissa Liam ti manda a pulire il bagno ("se ci tieni ai tuoi pollici…"): la tessera con la G non si può saltare.
> - **S07** diviso in **S07** (bagno, tessera G) e **S07B** (Tadhg McSeagull). **Tadhg è obbligatorio**: puoi incontrarlo prima o dopo Liam, ma il cellulare si sblocca solo dopo averlo ascoltato. La sua leggenda (Glen Bootleg, il patto con alcuni capi della Society of United Irishmen nel 1798, la sconfitta nel sangue — anche qui ad Arklow) ha un tema suo, `legend`: sfondo color sangue, musica cupa.
> - **Il PIN non blocca più**: sotto il tastierino c'è "Rimetti via il telefono", che porta al pub (**S08A**). Da lì: riprovare il PIN, tornare da Liam (**S08B**, brindavi "ai settantacinque anni dell'Arklow"), tornare da Tadhg (**S08C**, "nei patti contano le date"), oppure l'ubriaco al biliardo (**S08D**, "il pescatore": ti vomita sulle scarpe, avances, "No, grazie, preferisco la carne...", poi riprovi il PIN). Ogni incontro si fa una volta.
> - **Dadi** (S01, S04, S06, S10): l'esito mostra un breve **indizio**, poi "Continua". Nuovo dettaglio inventato in S06 (4–6): il compagno di rissa ti teneva un braccio sulle spalle e rideva.
> - **S11**: nella cassetta solo documenti e una rivista di ricette, nessuna ricetta in vista. **S13**: la pagina piegata nel libro di Dunn è la meringata al limone, e Tina dice che è il dolce preferito di Denise.
> - **S13 ↔ S15**: ognuno dei due si visita una volta sola (flag `meringata`, `ristampa`), niente giri a vuoto.
> - **S14**: hai perso la memoria, quindi non "riconosci" Glen. Qualcosa nella memoria si contrae e la didascalia ti dà il nome.
> - Carte: per ora usano le tre illustrazioni esistenti (inventore, caput mundi, libraio), in attesa dei tarocchi.
> - Testi: paragrafi spezzati in frasi, "Dà a Tina" → "Dai", "Collin St street 6" → "Collin Street 6".
>
> **Aggiunte del 24/11/2026** (esplorazione facoltativa):
>
> - **S04 → S04A → S04B**: dopo Cillian, prima di uscire, puoi osservare il dipinto nella hall: uomini col volto coperto che bastonano soldati inglesi, la targhetta «Irish Society sfida la gabbia inglese – J. Moonshine 1798», il rosso come sangue, ferite e mutilazioni, e un personaggio intonso dal sorriso smagliante che ti scruta, con gli occhi che non seguono il sorriso. Tema `legend`, flag `dipinto`.
> - **S11**: nella cassetta anche le riviste di ricette della serie Forky's. Poi scegli: biblioteca, oppure **porta sul retro (S11A)**: vetro rotto, puoi infilarci la mano (**S11B**, dado: solo con 6 riesci).
>   - 1–5 → **S11C**: ti tagli (flag `mano_ferita`), il cane si lancia contro la porta, te ne vai.
>   - 6 → **S11D**: entri nella cucina a soqquadro, arriva il cane, gli chiudi la porta della cucina in faccia; prima di scappare noti sul tavolo un libro antico, «Sefer ha-Zohar – La via attraverso i tarocchi» (flag `zohar`).
> - **S14**: la tomba non è più di Montgomery ma di **John Moonshine** (lo stesso nome del pittore del dipinto nella hall).
>
> **Modifiche del 26/11/2026**:
>
> - **Ferita alla tempia**: in `S01` solo la fitta; il sangue lo scopri nell'intermezzo **S04C**, riflesso in un coccio di bottiglia. Nel bagno (`S07`) pulisci il vomito con uno straccio e provi a pulirti la ferita, ma non c'è carta igienica.
> - **S04**: Cillian ripete le parole della moglie, sconvolta e disgustata: «Pietoso. Indecoroso. E soprattutto alterato.» Nessun accenno al sangue.
> - **S04B**: il dipinto mostra i soldati di re Giorgio III; il personaggio intonso ha i capelli rossi e un sorriso bianco e affascinante.
> - **Intermezzi** (con un luogo «per strada» sulla mappa): **S04C** hotel → pub, nebbia (tema `fog`), ti perdi per più di un'ora con fitte alla tempia, il coccio, la sensazione di essere osservato (dado: guardi nella nebbia); **S09A** pub → Collin Street, pioggia, paura della rissa e della polizia (un'auto all'incrocio; in `S10` resta solo un'eco); **S11E** casa di Denise → biblioteca, e se ti sei tagliato tieni la mano in tasca, sporcando la tessera di Dunn.
> - **Tadhg** (`S07B`, `S08C`) non nomina più Glen: parla dello sconosciuto dai capelli rossi e accenna alle storie di patti agli incroci, poi si zittisce e beve. Il nome **Glen Bootleg** e la leggenda del 1798 arrivano solo nel libro di **S14**.
> - **Tessera con la G**: plastica vecchia e consumata, foto, la G e un codice identificativo. In `S14` Tina legge il codice e dice «risulta un prestito a suo nome, già restituito», poi prende il libro dallo scaffale e chiede «Vuole consultarlo di nuovo?» (corretto il 6/12: prima il libro risultava ancora in prestito ma stava in biblioteca); il protagonista non chiede il proprio nome per non insospettirla.
> - **Tessera di Dunn e totem** (`S12A`–`S12F`, `S13`): non la mostri a Tina. Dado per distrarla (3–6: squilla il telefono); se ti sei tagliato la tessera è sporca di sangue e serve pulirla con **due** dadi riusciti di fila (3–6). Riuscita: i prestiti di Dunn, «Forky's – Dolci di casa» (la serie delle riviste di Denise) e la pagina della meringata (flag `meringata`). Fallimento (**S12F**): Tina ti ha visto armeggiare, sfila la tessera dal totem, non crede alla scusa («l'hai trovata per strada») e **se la tiene** per restituirla a Dunn, minacciando la sicurezza (flag `totem_fallito`, la tessera di Dunn esce dall'inventario: malus per il Capitolo 2); in `S14` ti guarda con sospetto. Un solo tentativo (flag `totem_provato`).
> - **29/11/2026 — Glen e Moonshine**: **Glen Bootleg** ha i capelli rossi e un sorriso splendente, sorride sempre ma gli occhi sono freddi e distaccati; ieri sera eri con **lui**. **John Moonshine** è il pittore del 1798, membro della Society of United Irishmen, con i capelli bianchi/grigi anche se ritratto giovane; morì dissanguato, come se avesse usato il suo sangue per dipingere le ultime tele. Il **dipinto nella hall** (`S04B`) mostra **solo Glen**, intonso in mezzo alla battaglia. Il **libro in `S14`** parla di Moonshine (la sua tomba a St. Saviour's) e di Glen (i patti con la Society, il legame con Moonshine), e mostra l'**autoritratto di Moonshine con Glen alle sue spalle** («Autoritratto con G. B., 1798»): il protagonista riconosce Glen, lo sconosciuto di ieri sera, e segue il collegamento verso Moonshine.
> - Nomi definitivi: la tomba è di **John Moonshine**; il libro in cucina è «**Sefer ha-Zohar** – La via attraverso i tarocchi»; la targhetta del dipinto dice «**Society of United Irishmen** sfida la gabbia inglese – J. Moonshine 1798», come il libro di `S14`.
> - **29/11/2026 sera — `S14` diviso in due**, per dare più enfasi alla lettura: **`S14`** «Un prestito a tuo nome» è il dialogo con Tina (la tessera, il nome non chiesto, «C'è un prestito a suo nome»), tema `library`, pulsante «**Apri il libro**»; **`S14B`** «Il libro del 1798» è la lettura (Moonshine, Glen, l'autoritratto), tema `mist`, ed è la **fine del Capitolo 1**, con il pulsante per il Capitolo 2. Quello che qui sotto si dice del libro di `S14` ora vale per `S14B`.
> - **30/11/2026 — lo snodo diventa un parchetto** (richiesta dell'utente): `S2_STRADE` (id invariato, così i salvataggi restano validi) è ora «La panchina del parchetto»: una panchina in un piccolo parco con una croce di pietra al centro del prato; luogo `parco` sulla mappa, tema `fog`; le uscite «Torna in strada» diventano «Torna al parchetto». **Appunti**: 22 appunti in `story.json` → `notes`, presi con `addNotes` nelle scene che danno informazioni (dipinto, Tadhg, SMS di Ellyn, meringata, libro del 1798; nel Capitolo 2 enigma della sagrestia, tombe, *L'amore*, libri, Denise e Trish, indirizzo e dolce di Trish, *Il Patto*, prezzo, calendario lunare, cammino del sole, serpente, *La Colpa*, *La Caduta*); si rileggono dallo zaino, scheda «Appunti».
> - **29/11/2026 sera — Capitolo 2 nel gioco** (42 nodi `S2_*`, dagli appunti dell'utente): `S2_INIZIO` (biblioteca, 50 €) → snodo **`S2_STRADE`** «Per le strade di Arklow» (una carta per ogni luogo conosciuto) → chiesa (`S2_SEAN` la prima volta, poi `S2_CHIESA`; `S2_SEAN_CHIAVE` dopo aver visto la tomba di Ormonde; `S2_SAGRESTIA` chiavistello → `S2_ARCHIVIO` chiave; `S2_ALCOVA_INTRO` Padre Sean esce → `S2_ALCOVA` orologio astronomico → `S2_CRIPTA` → `S2_FIAMMIFERO` dado → **`S2_FINE` fine Capitolo 2**), cimitero (`S2_CIMITERO`, tre tombe, `S2_LETTERA` *L'amore*), biblioteca (`S2_BIBLIOTECA`, `S2_TINA_LIBRI` dopo Padre Sean, tre libri, `S2_BACHECA` con l'indirizzo di Trish, `S2_TOTEM` se hai ancora la tessera di Dunn), casa di Denise (`S2_DENISE` → bidone → retro → `S2_PATTO` *Il Patto*), hall (`S2_HALL_MOGLIE`, i nodi scritti dall'utente: meringata e indirizzo), Lady Trish (`S2_TRISH`: troppo presto / il prezzo / la meringata → salotto con calendario lunare e incisione del sole → serpente → Patrick (dado) → *La Colpa* → congedo), pasticceria (−30 €). Frammenti: `frammento_amore`, `frammento_patto`, `frammento_colpa`, `frammento_caduta`.

## Atto I — Il risveglio al Dorney's Lodge Hotel

### `S01` — Il risveglio (Schermata iniziale)
* **Testo:** Senti il tessuto ruvido stropicciarti la faccia; l'odore di lana umida, polvere e sigaretta ti si inarca per le narici, fondendosi con la tua coscienza. Apri gli occhi impastati, come se non volessero lasciarti svegliare, e la vista si snebbia a poco a poco come una tenda di velluto pesante. Sulla parete, un orologio a cucù segna le 9:06, ma le lancette sembrano lente, come se ogni tic-tac richiedesse uno sforzo disumano ai suoi ingranaggi più vecchi di te. Una fitta ti prende alla tempia: tocchi e senti del sangue ormai rappreso. Ti tasti per assicurarti di essere intero, che ogni pezzo sia al suo posto. Chi sono? Come mi chiamo? E come sono finito qui?
* **Meccanica:** `Dado` — Verifica lucidità / Vertigine (`1d6`: `1-2` una vertigine ti sale dallo stomaco e ti fa sbandare; `3-6` reggi l'urto e metti a fuoco la stanza).
* **Collegamenti:**
  * Qualunque esito $\rightarrow$ `S02`

### `S02` — La stanza di quart'ordine
* **Testo:** Ti alzi, ancora vestito, su un letto dalle coperte pesanti che sanno di muffa. Intorno c'è una stanza da albergo di quart'ordine: carta da parati sbeccata, mobili vetusti con orli e merletti di sessant'anni prima, mai raffinati nemmeno quando erano stati creati. Nella giacca trovi una scatoletta di fiammiferi con il nome del pub e **due fiammiferi**, un **ritaglio di giornale** sulla vittoria e l'anniversario della squadra di calcio di Arklow (fondata nel 1948), una **tessera di biblioteca** non tua intestata a *Patrick Dunn* e il tuo **cellulare**. Il telefono è un guscio morto: niente linea, niente invio, niente app per capire chi sei, solo un SMS di *Ellyn*: *"Non credo di poterci essere, vai tu, Collin St street 6. Denise ti saprà dare una mano, lei ha il libro che cerchi"*.
* **Meccanica:** `Scelta`
* **Collegamenti:**
  * *"Esamina meglio i fiammiferi e il ritaglio di giornale"* $\rightarrow$ `S03`
  * *"Esci dalla stanza e vai nella hall da Cillian"* $\rightarrow$ `S04`

### `S03` — Dettagli nella giacca (Micro-scelta)
* **Testo:** Stringi tra le dita la scatoletta con solo due fiammiferi: risorsa scarsa, ma utile se serve luce o fuoco. Sul giornale spicca la squadra di Arklow, fondata nel 1948, con il numero dell'anniversario celebrato. Il cellulare resta bloccato sul PIN e la tempia ti pulsa ancora di adrenalina e dolore.
* **Meccanica:** `Scelta`
* **Collegamenti:**
  * *"Scendi nella hall a parlare con Cillian"* $\rightarrow$ `S04`

### `S04` — La hall, la moglie di Cillian e Lady Trish D.
* **Testo:** È un albergo polveroso a due stelle, con poche stanze. Cillian ti guarda storto: ti sei presentato verso le quattro del mattino battendo i pugni sull'uscio, alticcio, puzzando d'alcol. A riceverti era stata **sua moglie**, chiamata da lui perché preoccupata per il tuo stato. Stava per far chiamare la polizia, poi gli hai promesso il doppio in contanti e ti hanno dato una stanza. *"Stamattina è uscita presto"*, borbotta Cillian, *"diceva che ridursi così era un cattivo presagio. È andata da una cartomante, **Lady Trish D.** Cose che non mi convincono... a volte sembra che certe persone si tirino addosso i guai o spariscano proprio quando serve"*. Ti indica dove andare verso il centro.
* **Meccanica:** `Dado` — Ascolto / Acume (`1d6`: `1-3` prendi le parole di Cillian come uno sfogo; `4-6` cogli che sua moglie era inquieta non solo per la tua notte, ma come se avesse sentito odore di guai).
* **Collegamenti:**
  * *"Vai al pub Maisie Kelly in Bridge Street 13"* $\rightarrow$ `S05`

---

## Atto II — Il Pub Maisie Kelly e il telefono

### `S05` — Bridge Street 13: il Maisie Kelly
* **Testo:** Una bettola stretta e sporca, ficcata in un vicolo poco distante dall'hotel. Un tavolo da biliardo, aria pesante, odore di alcol e fumo. Dietro il bancone c'è Liam: abiti stinti, occhi puntuti, gote rubiconde. Ti squadra di cattivo occhio, come un conto rimasto aperto dalla notte prima.
* **Meccanica:** `Scelta`
* **Collegamenti:**
  * *"Parla con Liam per sapere cosa è successo la sera prima"* $\rightarrow$ `S06`
  * *"Guardati intorno: noti il bagno sporco e un vecchio nell'angolo"* $\rightarrow$ `S07`

### `S06` — La rissa e il bagno
* **Testo:** Liam ti guarda torvo. La sera prima hai provocato una rissa da ubriaco insieme a un tizio di cui nessuno ricorda il nome, per via del tuo tifo per l'Arklow contro i Wicklow Rovers. Non ha chiamato la polizia perché non gli piacciono gli sbirri e perché stavi simpatico a Ellyn, la cameriera che oggi è a riposo. *"E poi"*, sbotta, *"sei andato in bagno e ci hai vomitato dentro"*. Chiedi l'indirizzo di Ellyn e si incavola, mandandoti a quel paese.
* **Meccanica:** `Dado` — Sangue freddo (`1d6`: `1-3` ti liquida senza aggiungere altro; `4-6` riesci a cogliere un dettaglio in più sul tuo stato prima che ti volti le spalle).
* **Collegamenti:**
  * *"Controlla il ritaglio dell'Arklow e prova a inserire il PIN sul cellulare"* $\rightarrow$ `S08`
  * *"Vai verso il bagno o verso il vecchio nell'angolo"* $\rightarrow$ `S07`

### `S07` — Il bagno e Tadhg McSeagull
* **Testo:** Nel bagno sporco, poggiata sulla tazza, trovi una tessera di cartone della biblioteca comunale: il volto sembra il tuo, ma del nome si legge solo l'iniziale **G**, il resto è grattato via dall'umidità; la prendi e la metti via. Nell'angolo della bettola c'è il vecchio Tadhg McSeagull, lo svitato del villaggio. Ti racconta di *Glen Bootleg*: pizzetto, capelli rossi, sorriso sempre smagliante, una leggenda — forse il diavolo o un folletto — che fa patti agli incroci ma dà sempre qualcosa di diverso da ciò che le persone vogliono. *"Ti ho visto con un tizio che me lo ricordava"*, dice il vecchio. *"Affabile, brillante, faceva ridere tutti... strano che nessuno si ricordi di lui"*.
* **Meccanica:** `Scelta`
* **Collegamenti:**
  * *"Ora che conosci il legame con l'Arklow, prova a sbloccare il cellulare"* $\rightarrow$ `S08`
  * *"Torna a parlare con Liam"* $\rightarrow$ `S06`

### `S08` — Il PIN del telefono (Schermata PIN)
* **Testo:** Hai il cellulare bloccato e tra le mani il ritaglio sull'anniversario e la fondazione dell'Arklow (1948). Provi a inserire il numero legato alla squadra per sbloccarlo.
* **Meccanica:** `PIN` — Codice a 4 cifre legato all'anno di fondazione (`1948`) o al numero dell'anniversario riportato sull'articolo.
* **Collegamenti:**
  * *PIN corretto* $\rightarrow$ `S09`
  * *PIN errato* $\rightarrow$ resta su `S08` (*"Non si sblocca. Ricontrolla la data o il numero dell'anniversario sull'articolo dell'Arklow"*).

### `S09` — Gli SMS di Ellyn
* **Testo:** Il telefono si sblocca, ma resta inutile per capire chi sei: non ha linea, non permette di inviare messaggi e non ci sono app con tuoi dati o un nome. Restano solo gli SMS di Ellyn: *"Non credo di poterci essere, vai tu, Collin St street 6. Denise ti saprà dare una mano, lei ha il libro che cerchi"*.
* **Meccanica:** `Scelta`
* **Collegamenti:**
  * *"Vai in Collin St street 6 a cercare Denise"* $\rightarrow$ `S10`

---

## Atto III — Collin St street 6, la biblioteca e il cliffhanger su Glen

### `S10` — Collin St street 6: la porta e il sangue
* **Testo:** Suoni, ma non risponde nessuno. Controlli sotto il tappeto e provi ad aprire la porta, ma un cane da dentro non ti fa entrare e ti costringe a restare fuori. Noti però delle **tracce di sangue** sulla porta: Denise non sembra semplicemente uscita. Ti verrebbe da andare dalla polizia, ma ti fermi: non hai documenti, hai fatto una rissa la sera prima e sai che in queste zone certe cose con gli sbirri non vengono viste di buon occhio.
* **Meccanica:** `Dado` — Istinto / Osservazione (`1d6`: `1-2` pensi soprattutto al rischio di farti notare; `3-6` noti che il sangue è fresco e che qualcuno ha avuto fretta di andarsene).
* **Collegamenti:**
  * *"Controlla la cassetta delle lettere"* $\rightarrow$ `S11`

### `S11` — La cassetta delle lettere
* **Testo:** Nella cassetta delle lettere trovi documenti e una rivista di cucina che vengono dalla **Arklow Library, in 7 Main St**, e capisci che la **meringata al limone** è la ricetta preferita di Denise. Ma di Denise nessuna traccia: è irrintracciabile e quel sangue sulla porta continua a pesarti sullo stomaco.
* **Meccanica:** `Scelta`
* **Collegamenti:**
  * *"Vai alla Arklow Library in 7 Main St"* $\rightarrow$ `S12`

### `S12` — Arklow Library (7 Main St)
* **Testo:** Denise non c'è. Trovi una ragazza, Tina, che ti chiede una tessera se ti serve un libro. Hai con te la tessera di *Patrick Dunn* e la tessera con la tua foto e l'iniziale **G**.
* **Meccanica:** `Scelta`
* **Collegamenti:**
  * *"Dà a Tina la tessera di Patrick Dunn"* $\rightarrow$ `S13`
  * *"Dà a Tina la tua tessera con la G"* $\rightarrow$ `S14`
  * *"Chiedi a Tina di ristampare la tessera per leggere il nome"* $\rightarrow$ `S15`

### `S13` — La tessera di Patrick Dunn: la meringata al limone
* **Testo:** A quel nome risulta segnato un libro di ricette con una pagina piegata sulla **meringata al limone**, il dolce preferito di Denise. È un dettaglio che potrà tornarti utile più avanti, ma non ti dice dov'è finita Denise.
* **Meccanica:** `Scelta`
* **Collegamenti:**
  * *"Chiedi a Tina di cercare con la tua tessera (quella con la G)"* $\rightarrow$ `S14`
  * *"Chiedi a Tina una ristampa della tessera"* $\rightarrow$ `S15`

### `S14` — Il libro del 1798 e l'immagine di Glen (Cliffhanger)
* **Testo:** Con la tua tessera salta fuori a tuo nome un libro esoterico sui patti della **Rivolta irlandese del 1798**, che rimanda alla **St. Saviour's Church** e alla tomba di un certo **John Moonshine**. Mentre guardi il libro, ti trovi davanti l'immagine di **Glen**: il respiro ti si ferma. Quel viso, quel pizzetto, quello sguardo sono identici a quelli del tizio con cui eri la sera prima al pub. Un brivido ti corre lungo la schiena mentre ti chiedi cosa significhi davvero quel volto... e chi fossi tu accanto a lui.
* **Meccanica:** `Nessuna` — Chiusura di capitolo.
* **Collegamenti:**
  * **Fine Capitolo 1** $\rightarrow$ `S16` (*Inizio Capitolo 2: St. Saviour's Church e la tomba di John Moonshine*)

### `S15` — Richiesta di ristampa (Micro-scelta)
* **Testo:** Provi a chiedere a Tina una ristampa per leggere il tuo nome, ma lei ti dice che può farlo solo Denise, che per adesso non c'è.
* **Meccanica:** `Scelta`
* **Collegamenti:**
  * *"Usa la tessera con la G per cercare il libro a tuo nome"* $\rightarrow$ `S14`
  * *"Controlla la tessera di Patrick Dunn"* $\rightarrow$ `S13`

---

**Fine Capitolo 1**

---

## Corrispondenza degli id (6/12/2026)

Gli id vecchi di questo file e degli appunti, e quelli nuovi del gioco. Numeri: Capitolo 1 nell'ordine della bozza, Capitolo 2 nell'ordine in cui si incontrano i nodi dall'inizio del capitolo; 00 è la presentazione del capitolo.

| Id vecchio | Id nuovo | Titolo |
| ---------- | -------- | ------ |
| `CAP1` | `C1_00_presentazione` | Capitolo 1 |
| `CAP2` | `C2_00_presentazione` | Capitolo 2 |
| `S01` | `C1_01_risveglio` | Il risveglio |
| `S02` | `C1_02_stanza_quart_ordine` | La stanza di quart'ordine |
| `S03` | `C1_03_tasche_giacca` | Le tasche della giacca |
| `S03B` | `C1_04_ritaglio` | Il ritaglio |
| `S04` | `C1_05_hall` | La hall |
| `S04A` | `C1_06_quadro_hall` | Il quadro nella hall |
| `S04B` | `C1_07_dipinto_moonshine` | Il dipinto di J. Moonshine |
| `S04C` | `C1_08_nebbia` | Nella nebbia |
| `S05` | `C1_09_bridge_street_13` | Bridge Street 13: il Maisie Kelly |
| `S06` | `C1_10_rissa` | La rissa |
| `S07` | `C1_11_bagno` | Il bagno |
| `S07B` | `C1_12_tadhg_mcseagull` | Tadhg McSeagull |
| `S08` | `C1_13_pin_telefono` | Il PIN del telefono |
| `S08A` | `C1_14_nuovo_pub` | Di nuovo nel pub |
| `S08B` | `C1_15_liam_nuovo` | Liam, di nuovo |
| `S08C` | `C1_16_tadhg_nuovo` | Tadhg, di nuovo |
| `S08D` | `C1_17_pescatore` | Il pescatore |
| `S09` | `C1_18_sms_ellyn` | Gli SMS di Ellyn |
| `S09A` | `C1_19_verso_collin_street` | Verso Collin Street |
| `S10` | `C1_20_collin_street_6` | Collin Street 6 |
| `S11` | `C1_21_cassetta_lettere` | La cassetta delle lettere |
| `S11A` | `C1_22_porta_retro` | La porta sul retro |
| `S11B` | `C1_23_vetro_rotto` | Il vetro rotto |
| `S11C` | `C1_24_taglio` | Il taglio |
| `S11D` | `C1_25_cucina` | La cucina |
| `S11E` | `C1_26_verso_biblioteca` | Verso la biblioteca |
| `S12` | `C1_27_arklow_library` | Arklow Library |
| `S12A` | `C1_28_totem` | Il totem |
| `S12B` | `C1_29_tessera_patrick_dunn` | La tessera di Patrick Dunn |
| `S12C` | `C1_30_sangue_tessera` | Il sangue sulla tessera |
| `S12D` | `C1_31_ancora_tentativo` | Ancora un tentativo |
| `S12F` | `C1_32_tina_ti_scopre` | Tina ti scopre |
| `S13` | `C1_33_prestiti_patrick_dunn` | I prestiti di Patrick Dunn |
| `S14` | `C1_34_prestito_tuo_nome` | Un prestito a tuo nome |
| `S14B` | `C1_35_libro_1798` | Il libro del 1798 |
| `S15` | `C1_36_ristampa` | La ristampa |
| `S2_INIZIO` | `C2_01_libro_chiuso` | Il libro chiuso |
| `S2_STRADE` | `C2_02_panchina_parchetto` | La panchina del parchetto |
| `S2_SEAN` | `C2_03_padre_sean` | Padre Sean |
| `S2_CHIESA` | `C2_04_st_saviour_church` | St. Saviour's Church |
| `S2_CIMITERO` | `C2_05_cimitero_st_saviour` | Il cimitero di St. Saviour's |
| `S2_BIBLIOTECA` | `C2_06_nuovo_biblioteca` | Di nuovo in biblioteca |
| `S2_DENISE` | `C2_07_nuovo_collin_street` | Di nuovo in Collin Street |
| `S2_HALL_MOGLIE` | `C2_08_scuse_hall` | Scuse nella hall |
| `S2_TRISH` | `C2_09_lady_trish` | Lady Trish D. |
| `S2_PASTICCERIA` | `C2_10_pasticceria` | La pasticceria |
| `S2_SEAN_CHIAVE` | `C2_11_chiave_scrigno` | La chiave dello scrigno |
| `S2_SAGRESTIA` | `C2_12_chiavistello_archivio` | Il chiavistello dell'archivio |
| `S2_ALCOVA_INTRO` | `C2_13_padre_sean_esce` | Padre Sean esce |
| `S2_ALCOVA` | `C2_14_orologio_astronomico` | L'orologio astronomico |
| `S2_TOMBA_MOONSHINE` | `C2_15_tomba_john_moonshine` | La tomba di John Moonshine |
| `S2_TOMBA_ORMONDE` | `C2_16_tomba_brian_ormonde` | La tomba di Brian di Ormonde |
| `S2_TOMBA_MCROEY` | `C2_17_tomba_vivienne_mcroey` | La tomba di Vivienne McRoey |
| `S2_TINA_LIBRI` | `C2_18_tre_libri` | Tre libri |
| `S2_LIBRI` | `C2_19_libri_tina` | I libri di Tina |
| `S2_BACHECA` | `C2_20_bacheca` | La bacheca |
| `S2_TOTEM` | `C2_21_totem_nuovo` | Il totem, di nuovo |
| `S2_DENISE_BIDONE` | `C2_22_bidone` | Il bidone |
| `S2_HALL_MOGLIE_RISPOSTA` | `C2_23_dolce_addolcire` | Un dolce per addolcire |
| `S2_TRISH_PRESTO` | `C2_24_mano_tarocchi` | Mano o tarocchi? |
| `S2_TRISH_PREZZO` | `C2_25_prezzo` | Il prezzo |
| `S2_TRISH_DOLCE` | `C2_26_meringata` | La meringata |
| `S2_ARCHIVIO` | `C2_27_archivio` | L'archivio |
| `S2_CRIPTA` | `C2_28_cripta` | La cripta |
| `S2_LETTERA` | `C2_29_lettera_brian` | La lettera di Brian |
| `S2_LIBRO_ZOHAR` | `C2_30_zohar` | Lo Zohar |
| `S2_LIBRO_WICKLOW` | `C2_31_wicklow_bay` | Wicklow's bay |
| `S2_LIBRO_NUMISMATICA` | `C2_32_numismatica_tempi_re` | Numismatica ai tempi di re Giorgio III |
| `S2_TOTEM_KO` | `C2_33_tina_ti_scopre` | Tina ti scopre |
| `S2_TOTEM_OK` | `C2_34_prestiti_patrick_dunn` | I prestiti di Patrick Dunn |
| `S2_DENISE_RETRO` | `C2_35_cane_zohar` | Il cane e lo Zohar |
| `S2_TRISH_SERPENTE` | `C2_36_serpente` | Il serpente |
| `S2_FIAMMIFERO` | `C2_37_fiammifero` | Il fiammifero |
| `S2_PATTO` | `C2_38_segno_tamburino` | Il segno del tamburino |
| `S2_TRISH_PATRICK` | `C2_39_patrick` | Patrick |
| `S2_FINE` | `C2_40_impronte` | Le impronte |
| `S2_TRISH_COLPA` | `C2_41_storia_tamburino` | La storia del tamburino |
| `S2_TRISH_CONGEDO` | `C2_42_va_via` | Va' via |
