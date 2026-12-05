// tests/engine.test.js — Unit tests for src/engine.js (node --test, no deps).
// Run with: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_STATE,
  applyEffects,
  astroStep,
  buildStory,
  dialSetting,
  enterNode,
  exits,
  explore,
  hintFor,
  liveSets,
  mapProgress,
  meetsConditions,
  nodeKind,
  notesOf,
  staticExits,
  visibleCards,
  visibleTexts,
} from "../src/engine.js";

const item = (id, extra = {}) => ({ id, name: id, ...extra });
const state = (inventory = [], flags = []) => ({ inventory, flags });

// ── Story ─────────────────────────────────────────────────────

test("buildStory indexes nodes by id and rejects broken stories", () => {
  const story = buildStory({ start: "A", nodes: [{ id: "A" }, { id: "B" }] });
  assert.equal(story.start, "A");
  assert.equal(story.nodes.get("B").id, "B");
  assert.throws(() => buildStory({ nodes: [{ id: "A" }, { id: "A" }] }), /duplicate/);
  assert.throws(() => buildStory({ start: "X", nodes: [{ id: "A" }] }), /not found/);
  assert.throws(() => buildStory({}), /expected/);
});

// ── Effects ───────────────────────────────────────────────────

test("stackable items add up, unique items are not duplicated", () => {
  let s = applyEffects(EMPTY_STATE, { addToInventory: item("fiammiferi", { quantity: 2 }) });
  s = applyEffects(s, { addToInventory: item("fiammiferi", { quantity: 1 }) });
  assert.equal(s.inventory[0].quantity, 3);

  let u = applyEffects(EMPTY_STATE, { addToInventory: item("tessera") });
  u = applyEffects(u, { addToInventory: item("tessera") });
  assert.equal(u.inventory.length, 1);
});

test("removeFromInventory: by id removes, with quantity decrements", () => {
  const s = state([item("fiammiferi", { quantity: 2 }), item("tessera")]);
  const one = applyEffects(s, { removeFromInventory: { id: "fiammiferi", quantity: 1 } });
  assert.equal(one.inventory.find((i) => i.id === "fiammiferi").quantity, 1);
  const none = applyEffects(one, { removeFromInventory: { id: "fiammiferi", quantity: 1 } });
  assert.equal(none.inventory.some((i) => i.id === "fiammiferi"), false);
  const gone = applyEffects(s, { removeFromInventory: "tessera" });
  assert.equal(gone.inventory.some((i) => i.id === "tessera"), false);
});

test("effects order: remove, then add, then flags; no change returns the same object", () => {
  const s = applyEffects(state([item("a")]), {
    removeFromInventory: "a",
    addToInventory: item("a"),
    setFlags: ["x", "x"],
  });
  assert.deepEqual(s.inventory.map((i) => i.id), ["a"]);
  assert.deepEqual(s.flags, ["x"]);
  const same = state([], ["x"]);
  assert.equal(applyEffects(same, { setFlags: "x" }), same);
  assert.equal(applyEffects(same, null), same);
});

// ── Conditions and texts ──────────────────────────────────────

test("conditions: requires*/hideIf* on items and flags, all must hold", () => {
  const s = state([item("tessera")], ["tadhg"]);
  assert.equal(meetsConditions({ requiresItem: "tessera" }, s), true);
  assert.equal(meetsConditions({ hideIfItem: "tessera" }, s), false);
  assert.equal(meetsConditions({ requiresFlag: "tadhg", hideIfFlag: "liam" }, s), true);
  assert.equal(meetsConditions({ requiresFlag: "tadhg", hideIfFlag: "tadhg" }, s), false);
  const node = { cards: [{ textCard: "a" }, { textCard: "b", requiresFlag: "no" }] };
  assert.deepEqual(visibleCards(node, s).map((c) => c.textCard), ["a"]);
});

test("visibleTexts keeps strings and the conditional texts that apply", () => {
  const node = {
    texts: ["uno", { text: "ferito", requiresFlag: "mano_ferita" }, { text: "illeso", hideIfFlag: "mano_ferita" }],
  };
  assert.deepEqual(visibleTexts(node, state([], ["mano_ferita"])), ["uno", "ferito"]);
  assert.deepEqual(visibleTexts(node, EMPTY_STATE), ["uno", "illeso"]);
});

// ── Exits ─────────────────────────────────────────────────────

test("exits = staticExits filtered by conditions, with the card's effects applied", () => {
  const node = {
    cards: [
      { textCard: "Prendi", nextNode: "B", addToInventory: item("chiave") },
      { textCard: "Apri", nextNode: "C", requiresItem: "chiave" },
    ],
  };
  assert.equal(staticExits(node).length, 2);
  const out = exits(node, EMPTY_STATE);
  assert.deepEqual(out.map((e) => e.to), ["B"]);
  assert.equal(out[0].state.inventory[0].id, "chiave");
  assert.equal(out[0].label, 'carta "Prendi"');
  assert.deepEqual(exits(node, state([item("chiave")])).map((e) => e.to), ["B", "C"]);
});

test("dice, PIN and continue exits", () => {
  const dice = { dice: [{ range: [1, 3], nextNode: "A" }, { range: [4, 6], nextNode: "B" }] };
  assert.deepEqual(exits(dice, EMPTY_STATE).map((e) => e.label), ["dado 1–3", "dado 4–6"]);
  const pin = { pin: { code: "1", nextNode: "OK", leave: { label: "Rimetti via", nextNode: "PUB" } } };
  assert.deepEqual(exits(pin, EMPTY_STATE).map((e) => e.to), ["OK", "PUB"]);
  assert.equal(exits(pin, EMPTY_STATE)[1].label, "rimetti via");
  assert.deepEqual(exits({ nextNode: "Z" }, EMPTY_STATE).map((e) => e.label), ["continua"]);
  assert.deepEqual(exits({ isEnd: true }, EMPTY_STATE), []);
});

test("end of a chapter that goes on: an ending, and a way to the next chapter", () => {
  const story = buildStory({
    start: "A",
    nodes: [
      { id: "A", onEnter: { setFlags: "meringata" }, isEnd: true, nextChapter: { label: "Capitolo 2", nextNode: "B" } },
      { id: "B", isEnd: true },
    ],
  });
  const end = story.nodes.get("A");
  assert.deepEqual(exits(end, EMPTY_STATE).map((e) => [e.to, e.label]), [["B", "Capitolo 2"]]);
  const { endKeys, states } = explore(story);
  assert.deepEqual(endKeys.map((k) => states.get(k).id), ["A", "B"]);
  // flags carry over to the next chapter
  assert.ok(states.get(endKeys[1]).state.flags.includes("meringata"));
});

test("chapter opening: its own kind, one way on to the chapter's first scene", () => {
  const opening = { chapter: { number: 2, title: "Sottotitolo" }, nextNode: "S2", continueLabel: "Inizia" };
  assert.equal(nodeKind(opening), "chapter");
  assert.deepEqual(exits(opening, EMPTY_STATE).map((e) => [e.to, e.label]), [["S2", "continua"]]);
  // without nextNode it leads nowhere
  assert.equal(nodeKind({ chapter: { number: 2 } }), "none");
});

// ── Puzzles ───────────────────────────────────────────────────

test("hints: none before the hintAfter-th error, then one per error, the last repeating", () => {
  const hints = ["a", "b", "c"];
  assert.equal(hintFor(hints, 1), null); // default: from the 2nd error
  assert.deepEqual([2, 3, 4, 9].map((e) => hintFor(hints, e)), ["a", "b", "c", "c"]);
  assert.equal(hintFor("solo", 2, 3), null); // a single string, like the PIN's
  assert.equal(hintFor("solo", 3, 3), "solo");
  assert.equal(hintFor(undefined, 5), null);
});

test("minFlags: at least N of a list of flags", () => {
  const card = { minFlags: { count: 2, of: ["a", "b", "c"] } };
  assert.equal(meetsConditions(card, state([], ["a"])), false);
  assert.equal(meetsConditions(card, state([], ["a", "c"])), true);
  assert.equal(meetsConditions(card, state([], ["a", "x", "y"])), false);
});

test("dial lock: the hour (and the answer) depends on the game state", () => {
  const dial = {
    hours: [
      { hour: 14, answer: 11, minFlags: { count: 2, of: ["p1", "p2", "p3"] } },
      { hour: 12, answer: 10 },
    ],
    nextNode: "OPEN",
    leave: { label: "Torna in strada", nextNode: "STREET" },
  };
  assert.equal(dialSetting(dial, state([], ["p1"])).answer, 10);
  assert.equal(dialSetting(dial, state([], ["p1", "p3"])).hour, 14);
  assert.equal(nodeKind({ dial }), "dial");
  assert.deepEqual(exits({ dial }, EMPTY_STATE).map((e) => [e.to, e.label]), [
    ["OPEN", "chiavistello aperto"],
    ["STREET", "torna in strada"],
  ]);
});

test("astronomical clock: right rings, right values, right order", () => {
  const clock = {
    rings: [],
    solution: [
      { ring: "sole", value: "¾" },
      { ring: "orologio", value: ["18", "45"] },
      { ring: "luna", value: "Ultimo quarto" },
    ],
    nextNode: "CRYPT",
  };
  assert.equal(astroStep(clock, 0, "sole", ["¾"]), "ok");
  assert.equal(astroStep(clock, 0, "orologio", ["18", "45"]), "wrong"); // right value, wrong order
  assert.equal(astroStep(clock, 1, "orologio", ["18", "30"]), "wrong");
  assert.equal(astroStep(clock, 1, "orologio", ["18", "45"]), "ok");
  assert.equal(astroStep(clock, 2, "luna", "Ultimo quarto"), "solved");
  assert.equal(astroStep(clock, 3, "luna", "Ultimo quarto"), "wrong"); // nothing left to fix
  assert.equal(nodeKind({ astroClock: clock }), "astro");
  assert.deepEqual(staticExits({ astroClock: clock }).map((e) => e.kind), ["astro"]);
});

// ── Map ───────────────────────────────────────────────────────

test("enterNode adds place flags; mapProgress keeps the order of discovery", () => {
  const story = buildStory({
    start: "A",
    map: { locations: [{ id: "hotel", name: "H" }, { id: "pub", name: "P" }] },
    nodes: [
      { id: "A", location: "hotel", reveals: "pub", onEnter: { setFlags: "x" } },
      { id: "B", location: "pub" },
      { id: "C" },
    ],
  });
  let s = enterNode(story, "A", EMPTY_STATE);
  assert.deepEqual(s.flags, ["x", "visitato:hotel", "sentito:pub"]);
  assert.deepEqual(mapProgress(story, s, "A"), { visited: ["hotel"], heard: ["pub"], current: "hotel", located: [] });
  s = enterNode(story, "B", s);
  assert.deepEqual(mapProgress(story, s, "B"), { visited: ["hotel", "pub"], heard: [], current: "pub", located: [] });
  assert.equal(mapProgress(story, s, "C").current, "pub"); // no location: last visited
});

test("mapProgress: a place with requiresFlag is on the map only once its address is known", () => {
  const story = buildStory({
    start: "A",
    map: {
      locations: [
        { id: "hotel", name: "H", x: 10, y: 10 },
        { id: "trish", name: "T", x: 20, y: 20, requiresFlag: "indirizzo" },
      ],
    },
    nodes: [
      { id: "A", location: "hotel", reveals: "trish" }, // heard of, address unknown
      { id: "B", onEnter: { setFlags: "indirizzo" } }, // the address
      { id: "C", location: "trish" },
    ],
  });
  let s = enterNode(story, "A", EMPTY_STATE);
  assert.deepEqual(mapProgress(story, s, "A").located, ["hotel"]); // trish: only in the list
  s = enterNode(story, "B", s);
  assert.deepEqual(mapProgress(story, s, "B").located, ["hotel", "trish"]);
  // visiting a place puts it on the map even without the flag
  const v = enterNode(story, "C", enterNode(story, "A", EMPTY_STATE));
  assert.deepEqual(mapProgress(story, v, "C"), { visited: ["hotel", "trish"], heard: [], current: "trish", located: ["hotel", "trish"] });
});

test("addNotes writes notes down as flags; notesOf lists them in the order taken", () => {
  const story = buildStory({
    start: "A",
    notes: [
      { id: "luna", title: "Il calendario lunare", text: "22" },
      { id: "sole", title: "Il cammino del sole", text: "¾" },
    ],
    nodes: [
      { id: "A", onEnter: { addNotes: "sole" } },
      { id: "B", onEnter: { addNotes: ["luna", "sole"] } },
    ],
  });
  let s = enterNode(story, "A", EMPTY_STATE);
  assert.deepEqual(s.flags, ["appunto:sole"]);
  s = enterNode(story, "B", s); // "sole" again: not duplicated
  assert.deepEqual(s.flags, ["appunto:sole", "appunto:luna"]);
  assert.deepEqual(notesOf(story, s).map((n) => n.id), ["sole", "luna"]);
  // a note id the story no longer has (old save) is skipped
  assert.deepEqual(notesOf(story, state([], ["appunto:vecchio", "appunto:luna"])).map((n) => n.id), ["luna"]);
});

// ── Exploration ───────────────────────────────────────────────

test("explore finds every game state, endings, dead ends", () => {
  const story = buildStory({
    start: "A",
    nodes: [
      { id: "A", cards: [{ textCard: "x", nextNode: "B", setFlags: "f" }, { textCard: "y", nextNode: "B" }] },
      { id: "B", cards: [{ textCard: "fine", nextNode: "E", requiresFlag: "f" }] },
      { id: "E", isEnd: true },
    ],
  });
  const { states, endKeys, deadEnds, truncated } = explore(story);
  assert.equal(truncated, false);
  assert.equal(states.size, 4); // A, B with f, B without f, E
  assert.equal(endKeys.length, 1);
  // B without the flag has no card left: a dead end
  assert.equal(deadEnds.length, 1);
  assert.equal(states.get(deadEnds[0]).id, "B");
});

test("explore marks the first state of a node as reached by a shortest path", () => {
  const story = buildStory({
    start: "A",
    nodes: [
      { id: "A", cards: [{ textCard: "lungo", nextNode: "L" }, { textCard: "corto", nextNode: "E" }] },
      { id: "L", nextNode: "E" },
      { id: "E", isEnd: true },
    ],
  });
  const { states } = explore(story);
  const firstE = [...states.values()].find((s) => s.id === "E");
  assert.equal(firstE.via, 'carta "corto"');
});

test("explore stops at maxStates and reports it", () => {
  // Each lap adds a stackable item that a card looks at: endless distinct states
  const story = buildStory({
    start: "A",
    nodes: [
      {
        id: "A",
        cards: [
          { textCard: "giro", nextNode: "A", addToInventory: item("m", { quantity: 1 }) },
          { textCard: "con m", nextNode: "A", requiresItem: "m" },
        ],
      },
    ],
  });
  const { states, truncated } = explore(story, 50);
  assert.equal(truncated, true);
  assert.equal(states.size, 50);
});

test("explore ignores flags that no later scene checks (live sets)", () => {
  // "dipinto" is checked only in A; "pista" is checked in C, after B.
  const story = buildStory({
    start: "A",
    nodes: [
      {
        id: "A",
        cards: [
          { textCard: "guarda", nextNode: "B", setFlags: ["dipinto", "pista"] },
          { textCard: "tira dritto", nextNode: "B", hideIfFlag: "dipinto" },
        ],
      },
      { id: "B", nextNode: "C" },
      {
        id: "C",
        cards: [
          { textCard: "segui la pista", nextNode: "E", requiresFlag: "pista" },
          { textCard: "torna", nextNode: "E" },
        ],
      },
      { id: "E", isEnd: true },
    ],
  });
  const live = liveSets(story);
  assert.deepEqual([...live.get("B").flags], ["pista"]); // "dipinto" is dead after A
  const { states } = explore(story);
  // B and C: with and without "pista" (2 + 2), plus A and E
  assert.equal(states.size, 6);
  // the stored state is still the real one, "dipinto" included
  const b = [...states.values()].find((s) => s.id === "B" && s.state.flags.length);
  assert.deepEqual(b.state.flags, ["dipinto", "pista"]);
});
