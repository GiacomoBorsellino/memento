// engine.js — Pure gamebook rules: story lookup, inventory, flags, conditions.
//
// No React, no DOM: the same functions drive GameScreen in the browser and
// scripts/validate-story.js in Node, so the validator explores exactly the
// rules the game applies.
//
// Game state (what gets saved):  { inventory: Item[], flags: string[] }
// Item: { id, name, description, imagePath?, icon?, quantity? }
//   • an item with `quantity` is stackable: adding it again sums quantities
//   • an item without `quantity` is unique: adding it again does nothing

export const EMPTY_STATE = Object.freeze({ inventory: [], flags: [] });

const toArray = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

// ── Story ─────────────────────────────────────────────────────

/**
 * Turns the raw story.json into { title, start, nodes: Map<id, node> }.
 * Throws on problems that would make the game unplayable.
 */
export function buildStory(raw) {
  if (!raw || !Array.isArray(raw.nodes)) {
    throw new Error("story.json: expected { start, nodes: [...] }");
  }
  const nodes = new Map();
  for (const node of raw.nodes) {
    if (!node.id) throw new Error("story.json: a node has no id");
    if (nodes.has(node.id)) throw new Error(`story.json: duplicate id ${node.id}`);
    nodes.set(node.id, node);
  }
  const start = raw.start ?? raw.nodes[0]?.id;
  if (!nodes.has(start)) throw new Error(`story.json: start node ${start} not found`);
  return {
    title: raw.title ?? "",
    start,
    nodes,
    map: buildMap(raw.map),
    notes: new Map((raw.notes ?? []).map((n) => [n.id, n])),
  };
}

/**
 * story.json "map": { image?, width?, height?, locations: [{ id, name, x?, y?, note? }] }
 * → { image, width, height, locations: Map<id, location> } or null (no map).
 * A location without x/y is known only by name (shown in the map's margin).
 */
function buildMap(raw) {
  if (!raw || !Array.isArray(raw.locations)) return null;
  return {
    image: raw.image ?? null,
    width: raw.width ?? 1000,
    height: raw.height ?? 700,
    locations: new Map(raw.locations.map((l) => [l.id, l])),
  };
}

// ── Inventory & flags ─────────────────────────────────────────

export const hasItem = (state, id) => state.inventory.some((i) => i.id === id);
export const hasFlag = (state, flag) => state.flags.includes(flag);

function addItem(inventory, item) {
  const existing = inventory.find((i) => i.id === item.id);
  if (!existing) return [...inventory, { ...item }];
  if (item.quantity == null) return inventory; // unique item: no duplicates
  return inventory.map((i) =>
    i.id === item.id
      ? { ...i, quantity: (i.quantity ?? 1) + item.quantity }
      : i,
  );
}

// `what` is an item id (removes it entirely) or { id, quantity } (decrements).
function removeItem(inventory, what) {
  const id = typeof what === "string" ? what : what.id;
  const amount = typeof what === "string" ? Infinity : (what.quantity ?? 1);
  return inventory.flatMap((i) => {
    if (i.id !== id) return [i];
    const left = (i.quantity ?? 1) - amount;
    return left > 0 ? [{ ...i, quantity: left }] : [];
  });
}

/**
 * Applies the effects carried by a card, a dice rule or a node's onEnter:
 *   removeFromInventory: id | {id, quantity} | [...]   (applied first)
 *   addToInventory:      Item | Item[]
 *   setFlags:            string | string[]
 *   addNotes:            note id | note id[]   (→ flags "appunto:<id>")
 */
export function applyEffects(state, source) {
  if (!source) return state;
  let inventory = state.inventory;
  for (const r of toArray(source.removeFromInventory)) inventory = removeItem(inventory, r);
  for (const a of toArray(source.addToInventory)) inventory = addItem(inventory, a);

  let flags = state.flags;
  const newFlags = [...toArray(source.setFlags), ...toArray(source.addNotes).map((id) => NOTE + id)];
  for (const f of newFlags) {
    if (!flags.includes(f)) flags = [...flags, f];
  }
  return inventory === state.inventory && flags === state.flags
    ? state
    : { inventory, flags };
}

// ── Places (the town map) ─────────────────────────────────────
// A node may say where it happens ("location") and which places it makes
// the player hear about ("reveals"). Both become ordinary flags, added on
// arrival: "visitato:pub", "sentito:biblioteca". Being flags, they are saved
// with the game (no new field in the IndexedDB record), conditions can use
// them, and their order in `flags` is the order of discovery.

export const VISITED = "visitato:";
export const HEARD = "sentito:";

const placeFlags = (node) => [
  ...(node?.location ? [VISITED + node.location] : []),
  ...toArray(node?.reveals).map((id) => HEARD + id),
];

/** State after arriving on a node: its onEnter effects, then its place flags. */
export function enterNode(story, nodeId, state) {
  const node = story.nodes.get(nodeId);
  const entered = applyEffects(state, node?.onEnter);
  const places = placeFlags(node);
  return places.length ? applyEffects(entered, { setFlags: places }) : entered;
}

/**
 * What the map shows for a game state:
 *   visited: location ids in the order they were first visited
 *   heard:   ids heard of but not visited yet
 *   current: where the player is (the node's location, else the last visited)
 *   located: the known places (visited or heard) that can be drawn on the
 *            map: they have x/y, and the player knows where they are. A
 *            location with "requiresFlag" (e.g. the fortune teller, heard of
 *            long before her address) stays in the list only until that flag
 *            is set or the place is visited.
 */
export function mapProgress(story, state, nodeId) {
  const ids = (prefix) =>
    state.flags.filter((f) => f.startsWith(prefix)).map((f) => f.slice(prefix.length));
  const visited = ids(VISITED);
  const heard = ids(HEARD).filter((id) => !visited.includes(id));
  const current = story.nodes.get(nodeId)?.location ?? visited.at(-1) ?? null;
  const locate = (id) => {
    const l = story.map?.locations.get(id);
    if (typeof l?.x !== "number" || typeof l?.y !== "number") return false;
    return !l.requiresFlag || hasFlag(state, l.requiresFlag) || visited.includes(id);
  };
  const located = [...visited, ...heard].filter(locate);
  return { visited, heard, current, located };
}

// ── Notes (the player's notebook) ─────────────────────────────
// story.json "notes": [{ id, title, text, source? }] are the pieces of
// information worth keeping (a riddle, an inscription, an address). The
// effect "addNotes": "id" writes one down. Like places, a note taken is just
// a flag, "appunto:<id>": saved with the game (the IndexedDB record does not
// change), in the order the notes were taken.

export const NOTE = "appunto:";

/** The notes taken in `state`, in the order they were taken (unknown ids skipped). */
export const notesOf = (story, state) =>
  state.flags
    .filter((f) => f.startsWith(NOTE))
    .map((f) => story.notes?.get(f.slice(NOTE.length)))
    .filter(Boolean);

// ── Conditions ────────────────────────────────────────────────

export const CONDITION_KEYS = ["requiresItem", "hideIfItem", "requiresFlag", "hideIfFlag", "minFlags"];

/** How many of `flags` are set (minFlags: "at least N of these"). */
export const countFlags = (state, flags) => toArray(flags).filter((f) => hasFlag(state, f)).length;

/**
 * requiresItem / hideIfItem / requiresFlag / hideIfFlag / minFlags, all must
 * hold. Used by cards, conditional texts and the dial lock's hours.
 *   minFlags: { count: 2, of: ["frammento_patto", "frammento_colpa", …] }
 *   → at least `count` of those flags (a way to measure progress, e.g. how
 *     many pieces of a story the player has found, without counters)
 */
export function meetsConditions(obj, state) {
  if (obj.requiresItem && !hasItem(state, obj.requiresItem)) return false;
  if (obj.hideIfItem && hasItem(state, obj.hideIfItem)) return false;
  if (obj.requiresFlag && !hasFlag(state, obj.requiresFlag)) return false;
  if (obj.hideIfFlag && hasFlag(state, obj.hideIfFlag)) return false;
  if (obj.minFlags && countFlags(state, obj.minFlags.of) < (obj.minFlags.count ?? 1)) return false;
  return true;
}

/** The conditions set on a card or a text, as { key: value } (empty if none). */
export const conditionsOf = (obj) =>
  Object.fromEntries(CONDITION_KEYS.filter((k) => obj?.[k]).map((k) => [k, obj[k]]));

export const isCardVisible = meetsConditions;

export const visibleCards = (node, state) =>
  (node.cards ?? []).filter((c) => isCardVisible(c, state));

// ── Texts ─────────────────────────────────────────────────────
// An entry of "texts" is a string, or { text, requiresFlag?, hideIfFlag?,
// requiresItem?, hideIfItem? } to show it only in some game states
// (e.g. "you keep the wounded hand in your pocket" only with mano_ferita).

export const textOf = (t) => (typeof t === "string" ? t : (t?.text ?? ""));
export const isConditionalText = (t) =>
  typeof t === "object" && t !== null && Object.keys(conditionsOf(t)).length > 0;

/** The paragraphs the player reads on `node` in `state`, as strings. */
export const visibleTexts = (node, state) =>
  (node.texts ?? [])
    .filter((t) => typeof t === "string" || meetsConditions(t, state))
    .map(textOf);

export const findDiceRule = (node, roll) =>
  (node.dice ?? []).find((r) => roll >= r.range[0] && roll <= r.range[1]);

// ── Puzzles ───────────────────────────────────────────────────
// A puzzle node has one field describing it, a "nextNode" for when it is
// solved and an optional "leave": { label, nextNode } to walk away and come
// back later. kind (nodeKind) → field in story.json
export const PUZZLES = { pin: "pin", dial: "dial", astro: "astroClock" };
const SOLVED_LABEL = { pin: "PIN corretto", dial: "chiavistello aperto", astro: "orologio impostato" };

/**
 * Dial lock: which hour the clock beside it shows, and so which answer opens
 * it. "hours" is a list of { hour, answer, label?, hints?, …conditions }:
 * the first entry whose conditions hold wins (the last one should have none).
 */
export const dialSetting = (dial, state) =>
  (dial.hours ?? []).find((h) => meetsConditions(h, state)) ?? null;

/**
 * Which hint a puzzle shows after `errors` wrong attempts: none before the
 * `hintAfter`-th error (the puzzle shows its plain error text instead), then
 * one per error, the last one repeating. null = no hint.
 */
export const HINT_AFTER = 2;
export function hintFor(hints, errors, hintAfter = HINT_AFTER) {
  const list = toArray(hints);
  if (!list.length || errors < hintAfter) return null;
  return list[Math.min(errors - hintAfter, list.length - 1)];
}

/**
 * Astronomical clock: the player fixes the rings one at a time; the solution
 * is an ordered list of { ring, value } (value: one string per wheel of the
 * ring, or a single string for a one-wheel ring).
 * Fixing `ring` at `values` after `done` correct steps gives
 *   "ok" (right ring, right value, more to go) | "solved" | "wrong".
 */
export function astroStep(clock, done, ring, values) {
  const want = clock.solution?.[done];
  if (!want || want.ring !== ring) return "wrong";
  const expected = toArray(want.value).map(String);
  const given = toArray(values).map(String);
  if (expected.length !== given.length || expected.some((v, i) => v !== given[i])) return "wrong";
  return done + 1 === clock.solution.length ? "solved" : "ok";
}

/** What the player is asked to do on this node. */
export function nodeKind(node) {
  if (node.isEnd) return "end";
  if (node.cards) return "cards";
  if (node.dice) return "dice";
  for (const [kind, field] of Object.entries(PUZZLES)) if (node[field]) return kind;
  // Chapter opening: "Capitolo N", its subtitle and a card, then nextNode
  if (node.chapter && node.nextNode != null) return "chapter";
  if (node.nextNode != null) return "continue";
  return "none";
}

// How an exit is named in paths ("percorso più breve", validator reports)
const PATH_LABEL = {
  card: (ex) => `carta "${ex.label}"`,
  dice: (ex) => `dado ${ex.label}`,
  pin: (ex) => ex.label,
  dial: (ex) => ex.label,
  astro: (ex) => ex.label,
  leave: (ex) => ex.label.charAt(0).toLowerCase() + ex.label.slice(1),
  continue: () => "continua",
  chapter: (ex) => ex.label,
};

/**
 * Every way out of `node` given `state`: [{ to, state, label }].
 * Derived from staticExits (the one place that knows the mechanics): keep
 * the exits whose conditions hold, apply the effects of the card or dice
 * rule. Dice: every rule is possible. Puzzles (PIN, dial, astronomical
 * clock): the "solved" exit, plus `leave` if there is one.
 */
export function exits(node, state) {
  return staticExits(node)
    .filter((ex) => meetsConditions(ex.conditions, state))
    .map((ex) => ({
      to: ex.to,
      state: applyEffects(state, ex.source),
      label: PATH_LABEL[ex.kind](ex),
    }));
}

// ── Static view (no game state) ───────────────────────────────

/**
 * Every exit `node` could ever offer, conditions ignored: what the story graph
 * draws. [{ to, label, kind, conditions, source }]
 *   conditions: the card's requiresItem/hideIfItem/requiresFlag/hideIfFlag
 *               (empty object when the exit is always available)
 *   source:     the card or dice rule carrying the effects (null otherwise)
 */
export function staticExits(node) {
  switch (nodeKind(node)) {
    case "cards":
      return node.cards.map((c) => ({
        to: c.nextNode,
        label: c.textCard,
        kind: "card",
        conditions: conditionsOf(c),
        source: c,
      }));
    case "dice":
      return node.dice.map(({ range: [a, b] = [], ...r }) => ({
        to: r.nextNode,
        label: a === b ? `${a}` : `${a}–${b}`,
        kind: "dice",
        conditions: {},
        source: r,
      }));
    case "pin":
    case "dial":
    case "astro": {
      const kind = nodeKind(node);
      const p = node[PUZZLES[kind]];
      return [
        { to: p.nextNode, label: SOLVED_LABEL[kind], kind, conditions: {}, source: null },
        ...(p.leave
          ? [{ to: p.leave.nextNode, label: p.leave.label ?? "esci", kind: "leave", conditions: {}, source: null }]
          : []),
      ];
    }
    case "continue":
    case "chapter":
      return [{ to: node.nextNode, label: node.continueLabel ?? "continua", kind: "continue", conditions: {}, source: null }];
    case "end":
      // End of a chapter that goes on: "nextChapter": { label, nextNode }
      return node.nextChapter
        ? [{ to: node.nextChapter.nextNode, label: node.nextChapter.label ?? "capitolo successivo", kind: "chapter", conditions: {}, source: null }]
        : [];
    default:
      return [];
  }
}

// ── Play-through exploration ──────────────────────────────────

/** One key per distinct game situation: node + inventory + flags. */
export const stateKey = (id, st) =>
  `${id}|${st.inventory.map((i) => `${i.id}:${i.quantity ?? 1}`).sort().join(",")}` +
  `|${[...st.flags].sort().join(",")}`;

/** Flags and items that the conditions of `node` look at (cards, texts, dial hours). */
function referenced(node) {
  const flags = new Set();
  const items = new Set();
  const conditioned = [
    ...(node.cards ?? []),
    ...(node.texts ?? []).filter((t) => typeof t === "object" && t !== null),
    ...(node.dial?.hours ?? []),
  ];
  for (const c of conditioned) {
    for (const f of [c.requiresFlag, c.hideIfFlag, ...toArray(c.minFlags?.of)]) if (f) flags.add(f);
    for (const i of [c.requiresItem, c.hideIfItem]) if (i) items.add(i);
  }
  return { flags, items };
}

/**
 * Live flags and items: for each node, what some condition on that node OR
 * on any node reachable from it will ever look at ("live variables", as in
 * a compiler). Everything else can no longer change what the player sees or
 * can do, so two states that differ only there behave the same from here on.
 * Map<id, { flags: Set, items: Set }>
 */
export function liveSets(story) {
  const live = new Map([...story.nodes].map(([id, n]) => [id, referenced(n)]));
  const next = new Map([...story.nodes].map(([id, n]) => [id, staticExits(n).map((e) => e.to).filter((to) => live.has(to))]));
  // Fixed point: keep propagating backwards until nothing changes
  for (let changed = true; changed; ) {
    changed = false;
    for (const [id, own] of live) {
      for (const to of next.get(id)) {
        for (const kind of ["flags", "items"]) {
          for (const v of live.get(to)[kind]) {
            if (!own[kind].has(v)) {
              own[kind].add(v);
              changed = true;
            }
          }
        }
      }
    }
  }
  return live;
}

/**
 * Breadth-first search over EVERY reachable game state, with the same rules
 * as the game. Returns:
 *   states:    Map<key, { id, state, parent, via }>  (parent/via = how we got here)
 *   edges:     Map<key, key[]>  (state graph, for the trap analysis)
 *   endKeys:   states on a final node (an end with "nextChapter" also
 *              leads on to the next chapter)
 *   deadEnds:  states on a non-final node with no available choice
 *   truncated: true if maxStates was hit (results are partial)
 * Breadth-first means the first state recorded for a node is one reached by
 * a shortest path: the story graph uses it for "play from here".
 */
export function explore(story, maxStates = 50000) {
  const states = new Map();
  const edges = new Map();
  const endKeys = [];
  const deadEnds = [];
  let truncated = false;

  // Situations are told apart only by what still matters from that node on
  // (liveSets): a flag of Chapter 1 that no later scene checks does not
  // multiply every situation of Chapter 2. The state stored is a real one.
  const live = liveSets(story);
  const keyOf = (id, st) => {
    const l = live.get(id);
    return stateKey(id, {
      inventory: st.inventory.filter((i) => l.items.has(i.id)),
      flags: st.flags.filter((f) => l.flags.has(f)),
    });
  };

  const startState = enterNode(story, story.start, EMPTY_STATE);
  const startKey = keyOf(story.start, startState);
  states.set(startKey, { id: story.start, state: startState, parent: null, via: null });
  const queue = [startKey];

  // Index-based queue: shift() is O(n) and the queue can grow large.
  for (let head = 0; head < queue.length; head++) {
    const k = queue[head];
    const { id, state } = states.get(k);
    const node = story.nodes.get(id);
    const next = [];
    edges.set(k, next);

    if (node.isEnd) {
      // An ending counts as an ending even when the story goes on to the
      // next chapter: the play-through then carries on from there.
      endKeys.push(k);
      if (!node.nextChapter) continue;
    }
    const outs = exits(node, state).filter((o) => story.nodes.has(o.to));
    if (outs.length === 0) deadEnds.push(k);

    for (const o of outs) {
      const st = enterNode(story, o.to, o.state);
      const k2 = keyOf(o.to, st);
      next.push(k2);
      if (!states.has(k2)) {
        if (states.size >= maxStates) {
          truncated = true;
          continue;
        }
        states.set(k2, { id: o.to, state: st, parent: k, via: o.label });
        queue.push(k2);
      }
    }
  }

  return { states, edges, endKeys, deadEnds, truncated };
}
