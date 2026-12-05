// scripts/nuovo-nodo.js — Adds a new node to story.json with the right id.
//
//   npm run nuovo-nodo -- <capitolo> "<titolo>"            adds the node
//   npm run nuovo-nodo -- <capitolo> "<titolo>" --solo-id  only prints the id
//
// The id is C<capitolo>_<numero>_<testo> (scripts/node-ids.js): the next free
// number of the chapter, words from the title. The node is appended at the
// end of "nodes" as a skeleton (theme, one paragraph, nextNode) to complete:
// until then the validator reports what is missing. The rest of story.json
// is left byte for byte as it is.

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { nextNodeId } from "./node-ids.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, "public", "story.json");

const [chapterArg, title, ...flags] = process.argv.slice(2);
const chapter = Number(chapterArg);
if (!Number.isInteger(chapter) || chapter < 1 || !title) {
  console.error('Uso: npm run nuovo-nodo -- <capitolo> "<titolo>" [--solo-id]');
  console.error('es.: npm run nuovo-nodo -- 2 "La tomba di Vivienne McRoey"');
  process.exit(1);
}

const raw = readFileSync(file, "utf8");
const story = JSON.parse(raw);
const id = nextNodeId(story.nodes.map((n) => n.id), chapter, title);

if (flags.includes("--solo-id")) {
  console.log(id);
  process.exit(0);
}

const node = {
  id,
  title,
  theme: "mist",
  texts: ["Da scrivere."],
  nextNode: "DA_COMPLETARE",
  continueLabel: "Continua",
};
// The file's own line endings (CRLF on a Windows checkout), so they never mix
const eol = raw.includes("\r\n") ? "\r\n" : "\n";
// Same layout as the other nodes: 4 spaces for the node, 6 for its fields
const block = JSON.stringify(node, null, 2).replace(/\n/g, `${eol}    `);

// Insert before the "]" that closes "nodes" (the last one in the file)
const close = raw.lastIndexOf(`${eol}  ]`);
const head = close < 0 ? "" : raw.slice(0, close);
if (!head.endsWith("}")) {
  console.error("Non trovo la fine dell'elenco dei nodi in story.json: aggiungi il nodo a mano con id " + id);
  process.exit(1);
}
writeFileSync(file, `${head},${eol}    ${block}${raw.slice(close)}`);

console.log(`Aggiunto ${id} in fondo a story.json.`);
console.log('Da completare: "texts", "theme", la meccanica (cards, dice, nextNode…) e chi ci porta;');
console.log("poi npm run validate.");
