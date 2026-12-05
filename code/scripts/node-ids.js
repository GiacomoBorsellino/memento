// scripts/node-ids.js — How node ids are made (author's rule, 6/12/2026):
//
//   C<chapter>_<number>_<text>       e.g. C1_07_dipinto_moonshine
//
//   chapter  the chapter the node belongs to (1, 2, …)
//   number   a counter per chapter, two digits or more, NEVER reused: a scene
//            added later takes the next free number even if, in the story,
//            it sits between two older ones. 00 is the chapter opening.
//   text     readable words from the scene's title (lowercase, no accents,
//            no articles), joined by "_"
//
// Scene images follow the same numbers: <title>_capitolo_<chapter>_nodo_<number>.png
// Used by scripts/nuovo-nodo.js and by the validator. Pure functions, no I/O.

export const NODE_ID = /^C(\d+)_(\d{2,})_([a-z0-9]+(?:_[a-z0-9]+)*)$/;

/** { chapter, number, text } of a well-formed id, or null. */
export function parseNodeId(id) {
  const m = NODE_ID.exec(id ?? "");
  return m ? { chapter: Number(m[1]), number: Number(m[2]), text: m[3] } : null;
}

// Words that say nothing on their own: left out of the id
const STOPWORDS = new Set(
  ("il lo la i gli le l un uno una di d del dello della dei degli delle da dal dallo dalla dai " +
    "a al allo alla ai agli alle e ed in nel nello nella nei con su sul sullo sulla per tra fra che " +
    "dell nell dall all sull") // what is left of "dell'archivio" & co.
    .split(" "),
);

/** "Il dipinto di J. Moonshine" → "dipinto_j_moonshine" (at most `words` words). */
export function slugify(title, words = 3) {
  const parts = String(title ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // accents
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    // single letters ("J. Moonshine", "Saviour's") say nothing; numbers stay
    .filter((w) => (w.length > 1 || /\d/.test(w)) && !STOPWORDS.has(w));
  return parts.slice(0, words).join("_") || "nodo";
}

/** "C2_07_tomba_ormonde" from its parts. */
export const makeNodeId = (chapter, number, text) =>
  `C${chapter}_${String(number).padStart(2, "0")}_${text}`;

/** The id for a new node of `chapter` titled `title`, given the existing ids. */
export function nextNodeId(existingIds, chapter, title) {
  const used = [...existingIds]
    .map(parseNodeId)
    .filter((p) => p && p.chapter === chapter)
    .map((p) => p.number);
  const number = used.length ? Math.max(...used) + 1 : 0;
  return makeNodeId(chapter, number, slugify(title));
}
