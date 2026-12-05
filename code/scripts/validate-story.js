// scripts/validate-story.js — Checks story.json before you play it.
//
//   npm run validate                 → checks public/story.json
//   npm run validate -- other.json   → checks another file
//
// 1. Static checks: ids, themes, exits that point to missing nodes, dice that
//    don't cover 1–6, missing images.
// 2. Play-through: explores EVERY reachable game state (node + inventory +
//    flags) with the same rules as the game (src/engine.js), and reports:
//      • dead ends:  a non-final node where no choice is available
//      • traps:      states from which no ending can be reached (endless loops)
//      • nodes that can never be reached
// Exit code 1 if there are errors.

import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildStory,
  conditionsOf,
  explore,
  nodeKind,
  PUZZLES,
  staticExits,
  isConditionalText,
  visibleTexts,
  VISITED,
  HEARD,
} from "../src/engine.js";
import { THEMES } from "../src/components/Background/themes.js";
import { parseNodeId } from "./node-ids.js";

const MAX_STATES = 50000;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.resolve(process.argv[2] ?? path.join(root, "public", "story.json"));

const errors = [];
const warnings = [];

function fail(msg) {
  console.error(`✖ ${msg}`);
  process.exit(1);
}

let story;
try {
  story = buildStory(JSON.parse(readFileSync(file, "utf8")));
} catch (e) {
  fail(`${path.relative(process.cwd(), file)}: ${e.message}`);
}

const toArray = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const publicAsset = (p) => existsSync(path.join(root, "public", p.replace(/^\.?\//, "")));

// ── 1. Static checks ──────────────────────────────────────────

const itemsAdded = new Set();

// Dial lock: every hour needs an answer the dial can show, and the last hour
// must have no conditions, or in some game state the lock has no answer.
function checkDial(where, dial) {
  const min = dial.min ?? 0;
  const max = dial.max ?? 12;
  if (!Array.isArray(dial.hours) || !dial.hours.length) {
    errors.push(`${where} dial: "hours" mancante o vuoto`);
    return;
  }
  dial.hours.forEach((h, i) => {
    if (!Number.isInteger(h.hour) || h.hour < 0 || h.hour > 23) {
      errors.push(`${where} dial: ora ${i + 1} non valida (${h.hour}): serve un intero da 0 a 23`);
    }
    if (!Number.isInteger(h.answer) || h.answer < min || h.answer > max) {
      errors.push(`${where} dial: la risposta ${h.answer} dell'ora ${h.hour} non si può impostare (${min}–${max})`);
    }
  });
  if (Object.keys(conditionsOf(dial.hours.at(-1))).length) {
    errors.push(`${where} dial: l'ultima ora deve essere senza condizioni (vale quando nessun'altra vale)`);
  }
}

// Astronomical clock: rings with values, a solution made of existing rings
// (each at most once) and values that the ring's wheels can actually show.
function checkAstroClock(where, clock) {
  const rings = new Map((clock.rings ?? []).map((r) => [r.id, r]));
  if (!rings.size) errors.push(`${where} astroClock: "rings" mancante o vuoto`);
  for (const r of clock.rings ?? []) {
    if (!r.id) errors.push(`${where} astroClock: un disco non ha "id"`);
    if (!Array.isArray(r.wheels) || !r.wheels.length || r.wheels.some((w) => !Array.isArray(w) || !w.length)) {
      errors.push(`${where} astroClock: il disco "${r.id}" ha "wheels" vuoto o non valido`);
    }
  }
  if (rings.size !== (clock.rings ?? []).length) errors.push(`${where} astroClock: id dei dischi duplicati`);
  if (!Array.isArray(clock.solution) || !clock.solution.length) {
    errors.push(`${where} astroClock: "solution" mancante o vuota`);
    return;
  }
  const used = new Set();
  for (const step of clock.solution) {
    const ring = rings.get(step.ring);
    if (!ring) {
      errors.push(`${where} astroClock: la soluzione usa il disco "${step.ring}", che non esiste`);
      continue;
    }
    if (used.has(step.ring)) errors.push(`${where} astroClock: il disco "${step.ring}" compare due volte nella soluzione`);
    used.add(step.ring);
    const values = toArray(step.value).map(String);
    if (values.length !== ring.wheels.length) {
      errors.push(`${where} astroClock: il disco "${step.ring}" ha ${ring.wheels.length} rotelle, la soluzione dà ${values.length} valori`);
    } else {
      values.forEach((v, i) => {
        if (!ring.wheels[i].map(String).includes(v)) {
          errors.push(`${where} astroClock: il valore "${v}" non c'è sul disco "${step.ring}"`);
        }
      });
    }
  }
}

function checkItems(where, source) {
  for (const item of toArray(source?.addToInventory)) {
    if (!item.id || !item.name) errors.push(`${where} oggetto senza id o name`);
    if (item.imagePath && !publicAsset(item.imagePath)) {
      errors.push(`${where} immagine oggetto mancante: ${item.imagePath}`);
    }
    itemsAdded.add(item.id);
  }
}

// Node ids: C<chapter>_<number>_<text> (scripts/node-ids.js), each number
// used once per chapter. New nodes: npm run nuovo-nodo -- <chapter> "<title>"
const numbersUsed = new Map(); // "C1_07" → id
for (const id of story.nodes.keys()) {
  const parts = parseNodeId(id);
  if (!parts) {
    errors.push(`[${id}] id fuori schema: serve C<capitolo>_<numero>_<testo>, es. C1_07_dipinto_moonshine (npm run nuovo-nodo)`);
    continue;
  }
  const key = `C${parts.chapter}_${parts.number}`;
  if (numbersUsed.has(key)) errors.push(`[${id}] il numero ${parts.number} del capitolo ${parts.chapter} è già di ${numbersUsed.get(key)}`);
  else numbersUsed.set(key, id);
}

for (const node of story.nodes.values()) {
  const where = `[${node.id}]`;
  const kind = nodeKind(node);

  if (node.chapter) {
    // Chapter opening: "Capitolo N", subtitle, card; no paragraphs needed
    const ch = node.chapter;
    if (!Number.isInteger(ch.number) || ch.number < 1) {
      errors.push(`${where} chapter: "number" deve essere un intero da 1 in su`);
    }
    if (ch.cardPath && !publicAsset(ch.cardPath)) errors.push(`${where} chapter: immagine carta mancante: ${ch.cardPath}`);
    if (node.nextNode == null) errors.push(`${where} chapter: serve "nextNode" (la prima scena del capitolo)`);
    if (node.texts?.length) warnings.push(`${where} "texts" ignorato: la presentazione del capitolo non mostra paragrafi`);
  } else if (!Array.isArray(node.texts) || node.texts.length === 0) {
    errors.push(`${where} "texts" mancante o vuoto`);
  } else {
    node.texts.forEach((t, i) => {
      const ok = typeof t === "string" || (typeof t === "object" && typeof t?.text === "string");
      if (!ok) errors.push(`${where} testo ${i + 1}: serve una stringa o { "text": "...", condizioni }`);
      else if (typeof t === "object" && !isConditionalText(t)) {
        warnings.push(`${where} testo ${i + 1} è un oggetto senza condizioni: basta la stringa`);
      }
    });
  }
  if (!node.theme) warnings.push(`${where} nessun "theme"`);
  else if (!THEMES[node.theme]) errors.push(`${where} tema sconosciuto "${node.theme}"`);

  const mechanics = ["cards", "dice", ...Object.values(PUZZLES)].filter((k) => node[k]);
  if (mechanics.length > 1) errors.push(`${where} più meccaniche insieme: ${mechanics.join(", ")}`);
  if (kind === "none") {
    errors.push(`${where} nessuna uscita: servono cards, dice, pin, dial, astroClock, nextNode o isEnd`);
  }
  if (node.chapter && mechanics.length) {
    errors.push(`${where} "chapter" va da solo: il nodo usa anche ${mechanics[0]}`);
  }
  if (node.nextChapter && !node.isEnd) {
    warnings.push(`${where} "nextChapter" ignorato: vale solo su un nodo con "isEnd"`);
  }
  if (mechanics.length && node.nextNode != null) {
    warnings.push(`${where} "nextNode" ignorato: il nodo usa ${mechanics[0]}`);
  }

  // The scene's picture: the file exists, "after" is one of the paragraphs,
  // and the name follows the rule <titolo>_capitolo_<N>_nodo_<id>
  // One picture per node (the author's rule): "image" is a single object
  if (Array.isArray(node.image)) {
    errors.push(`${where} image: una sola immagine per nodo (qui c'è un elenco); se servono più disegni, uniscili in un'unica immagine`);
  }
  for (const img of toArray(node.image)) {
    if (!img.src) errors.push(`${where} image: manca "src"`);
    else {
      if (!publicAsset(img.src)) errors.push(`${where} image: file mancante: ${img.src}`);
      // <title>_capitolo_<chapter>_nodo_<number>, with the node's own numbers
      const base = path.basename(img.src, path.extname(img.src));
      const parts = parseNodeId(node.id);
      const suffix = parts && `_capitolo_${parts.chapter}_nodo_${String(parts.number).padStart(2, "0")}`;
      if (parts && !base.endsWith(suffix)) {
        warnings.push(`${where} image: il nome "${base}" non segue la regola <titolo>${suffix}`);
      }
    }
    const count = node.texts?.length ?? 0;
    if (img.after != null && !(Number.isInteger(img.after) && img.after >= 1 && img.after <= count)) {
      errors.push(`${where} image: "after" dev'essere il numero di un paragrafo, da 1 a ${count}`);
    }
    if (node.chapter) warnings.push(`${where} image ignorata: la presentazione del capitolo non la mostra`);
  }

  checkItems(`${where} onEnter:`, node.onEnter);

  if (node.cards) {
    if (!node.cards.length) errors.push(`${where} "cards" è vuoto`);
    node.cards.forEach((c, i) => {
      if (!c.textCard) errors.push(`${where} carta ${i + 1} senza "textCard"`);
      if (c.cardPath && !publicAsset(c.cardPath)) {
        errors.push(`${where} immagine carta mancante: ${c.cardPath}`);
      }
      checkItems(`${where} carta "${c.textCard}":`, c);
    });
  }

  if (node.dice) {
    const cover = Array(7).fill(0);
    node.dice.forEach((r) => {
      const [a, b] = r.range ?? [];
      if (!(a >= 1 && b <= 6 && a <= b)) {
        errors.push(`${where} range del dado non valido: ${JSON.stringify(r.range)}`);
        return;
      }
      for (let v = a; v <= b; v++) cover[v]++;
      checkItems(`${where} dado ${a}-${b}:`, r);
    });
    for (let v = 1; v <= 6; v++) {
      if (cover[v] === 0) errors.push(`${where} il risultato ${v} del dado non porta da nessuna parte`);
      if (cover[v] > 1) errors.push(`${where} il risultato ${v} del dado è coperto da più regole`);
    }
  }

  if (node.pin) {
    if (!/^\d+$/.test(String(node.pin.code ?? ""))) errors.push(`${where} PIN mancante o non numerico`);
  }

  // Puzzles: the hints start at the hintAfter-th wrong attempt (1 or more)
  for (const field of Object.values(PUZZLES)) {
    const after = node[field]?.hintAfter;
    if (after != null && !(Number.isInteger(after) && after >= 1)) {
      errors.push(`${where} ${field}: "hintAfter" dev'essere un intero da 1 in su`);
    }
  }

  if (node.dial) checkDial(where, node.dial);
  if (node.astroClock) checkAstroClock(where, node.astroClock);

  // Destinations: the same staticExits the engine and the story graph use,
  // so a new mechanic only has to be described once (in engine.js).
  for (const ex of staticExits(node)) {
    if (!story.nodes.has(ex.to)) {
      errors.push(`${where} ${ex.kind} "${ex.label}" → "${ex.to}" non esiste`);
    }
  }
}

// Conditions (on cards and on texts) about items nobody gives or flags
// nobody sets. Place flags (visitato:/sentito:) come from location/reveals.
const flagsSet = new Set();
for (const node of story.nodes.values()) {
  const sources = [node.onEnter, ...(node.cards ?? []), ...(node.dice ?? [])];
  for (const s of sources) toArray(s?.setFlags).forEach((f) => flagsSet.add(f));
  if (node.location) flagsSet.add(VISITED + node.location);
  toArray(node.reveals).forEach((id) => flagsSet.add(HEARD + id));
}
for (const node of story.nodes.values()) {
  const conditioned = [
    ...(node.cards ?? []).map((c) => [`la carta "${c.textCard}"`, c]),
    ...(node.texts ?? [])
      .map((t, i) => [`il testo ${i + 1}`, t])
      .filter(([, t]) => isConditionalText(t)),
    ...(node.dial?.hours ?? []).map((h) => [`l'ora ${h.hour} del chiavistello`, h]),
  ];
  for (const [what, obj] of conditioned) {
    for (const id of [obj.requiresItem, obj.hideIfItem]) {
      if (id && !itemsAdded.has(id)) {
        errors.push(`[${node.id}] ${what} usa l'oggetto "${id}", che nessun nodo dà`);
      }
    }
    if (obj.minFlags && !(Array.isArray(obj.minFlags.of) && Number.isInteger(obj.minFlags.count))) {
      errors.push(`[${node.id}] ${what}: "minFlags" vuole { "count": numero, "of": [flag…] }`);
    }
    for (const f of [obj.requiresFlag, obj.hideIfFlag, ...toArray(obj.minFlags?.of)]) {
      if (f && !flagsSet.has(f)) warnings.push(`[${node.id}] ${what} usa il flag "${f}", che nessun nodo imposta`);
    }
  }
}

// Town map: locations, and the nodes that point to them
const map = story.map;
if (map) {
  for (const [id, l] of map.locations) {
    if (!l.name) errors.push(`[mappa] il luogo "${id}" non ha "name"`);
    const hasX = typeof l.x === "number";
    const hasY = typeof l.y === "number";
    if (hasX !== hasY) errors.push(`[mappa] il luogo "${id}" ha solo una coordinata: servono x e y, oppure nessuna`);
    if (hasX && hasY && (l.x < 0 || l.x > map.width || l.y < 0 || l.y > map.height)) {
      errors.push(`[mappa] il luogo "${id}" è fuori dalla mappa (${map.width}×${map.height})`);
    }
    if (l.requiresFlag && !flagsSet.has(l.requiresFlag)) {
      warnings.push(`[mappa] il luogo "${id}" compare solo con il flag "${l.requiresFlag}", che nessun nodo imposta`);
    }
  }
  if (map.image && !publicAsset(map.image)) errors.push(`[mappa] immagine mancante: ${map.image}`);
}
const placesUsed = new Set();
for (const node of story.nodes.values()) {
  const refs = [node.location, ...toArray(node.reveals)].filter(Boolean);
  for (const id of refs) {
    placesUsed.add(id);
    if (!map) errors.push(`[${node.id}] usa il luogo "${id}", ma la storia non ha "map"`);
    else if (!map.locations.has(id)) errors.push(`[${node.id}] il luogo "${id}" non esiste in map.locations`);
  }
  if (map && !node.location && !node.chapter) warnings.push(`[${node.id}] nessun "location": sulla mappa resta il luogo precedente`);
}
for (const id of map?.locations.keys() ?? []) {
  if (!placesUsed.has(id)) warnings.push(`[mappa] il luogo "${id}" non è usato da nessun nodo`);
}

// Notes: well formed, and every "addNotes" points to an existing one
const notesTaken = new Set();
for (const [id, n] of story.notes) {
  if (!id || !n.title || !n.text) errors.push(`[appunti] l'appunto "${id ?? "?"}" ha bisogno di id, title e text`);
}
for (const node of story.nodes.values()) {
  const sources = [
    ["onEnter", node.onEnter],
    ...(node.cards ?? []).map((c) => [`carta "${c.textCard}"`, c]),
    ...(node.dice ?? []).map((r) => [`dado ${r.range?.join("-")}`, r]),
  ];
  for (const [what, s] of sources) {
    for (const id of toArray(s?.addNotes)) {
      notesTaken.add(id);
      if (!story.notes.has(id)) errors.push(`[${node.id}] ${what}: l'appunto "${id}" non esiste in "notes"`);
    }
  }
}
for (const id of story.notes.keys()) {
  if (!notesTaken.has(id)) warnings.push(`[appunti] l'appunto "${id}" non viene mai preso`);
}

// ── 2. Play-through exploration ───────────────────────────────

// Same BFS the story graph page uses (src/engine.js → explore)
const { states, edges, endKeys, deadEnds, truncated } = explore(story, MAX_STATES);

function pathTo(k) {
  const steps = [];
  for (let cur = k; cur; cur = states.get(cur).parent) {
    const s = states.get(cur);
    steps.unshift(s.via ? `(${s.via}) ${s.id}` : s.id);
  }
  return steps.join(" → ");
}

const describe = (k) => {
  const { state } = states.get(k);
  const inv = state.inventory.map((i) => i.id).join(", ") || "vuoto";
  const flags = state.flags.join(", ") || "nessuno";
  return `inventario: ${inv} · flag: ${flags}`;
};

for (const k of deadEnds) {
  errors.push(`Vicolo cieco in ${states.get(k).id}: nessuna scelta disponibile (${describe(k)})\n    percorso: ${pathTo(k)}`);
}

// States that can reach an ending (reverse search from the endings)
const reverse = new Map();
for (const [from, tos] of edges) {
  for (const to of tos) {
    if (!reverse.has(to)) reverse.set(to, []);
    reverse.get(to).push(from);
  }
}
const canFinish = new Set(endKeys);
const back = [...endKeys];
while (back.length) {
  for (const prev of reverse.get(back.pop()) ?? []) {
    if (!canFinish.has(prev)) {
      canFinish.add(prev);
      back.push(prev);
    }
  }
}

if (!truncated) {
  const trapped = [...states.keys()].filter((k) => !canFinish.has(k) && !deadEnds.includes(k));
  // Report only the first state of each trap (its parent can still finish)
  for (const k of trapped.filter((k) => canFinish.has(states.get(k).parent))) {
    errors.push(`Trappola in ${states.get(k).id}: da qui non si arriva a nessun finale (${describe(k)})\n    percorso: ${pathTo(k)}`);
  }
}

// Conditional texts: a node must never end up with no paragraph at all
const silent = new Set();
for (const [k, s] of states) {
  if (silent.has(s.id) || story.nodes.get(s.id).chapter) continue;
  if (visibleTexts(story.nodes.get(s.id), s.state).length === 0) {
    silent.add(s.id);
    errors.push(`[${s.id}] in questa situazione non ha nessun testo visibile (${describe(k)})\n    percorso: ${pathTo(k)}`);
  }
}

const reached = new Set([...states.values()].map((s) => s.id));
for (const id of story.nodes.keys()) {
  if (!reached.has(id)) warnings.push(`[${id}] non è raggiungibile da ${story.start}`);
}
if (truncated) warnings.push(`Esplorazione interrotta a ${MAX_STATES} stati: risultati parziali`);
if (endKeys.length === 0) errors.push("Nessun finale raggiungibile");

// ── Report ────────────────────────────────────────────────────

const endings = new Set(endKeys.map((k) => states.get(k).id));
console.log(`Storia: ${path.relative(process.cwd(), file)}`);
console.log(
  `  ${story.nodes.size} nodi · ${states.size} stati di gioco esplorati · ` +
    `finali raggiungibili: ${[...endings].join(", ") || "nessuno"}`,
);
warnings.forEach((w) => console.log(`⚠ ${w}`));
errors.forEach((e) => console.log(`✖ ${e}`));
if (errors.length) {
  console.log(`\n${errors.length} errori.`);
  process.exit(1);
}
console.log(`\n✔ Nessun errore${warnings.length ? ` (${warnings.length} avvisi)` : ""}.`);
