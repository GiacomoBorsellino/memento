// db.js — IndexedDB wrapper for Memento save system
//
// WHY IndexedDB over localStorage?
//   • Async: non-blocking, won't freeze the UI
//   • Much larger quota than localStorage (~5MB)
//   • Transactional: atomic writes, no corruption on crash
//   • Stores structured data natively (arrays, objects, blobs)
//   • Industry-standard for PWA offline storage
//
// DB: "memento-db"
// Store "saves"    — keyPath: "slot" ("autosave", "slot-1", "slot-2", ...)
// Store "settings" — no keyPath: one record under the key "utente"
//
// Schema history (DB_VERSION):
//   v1  saves: { slot, nodeIdx: number, inventory, timestamp }
//       nodeIdx was the node's position in the story array.
//   v2  saves: { slot, nodeId: string, inventory, flags: string[], timestamp }
//       nodes are addressed by id ("C1_01_risveglio"); flags added.
//   v3  + settings: { volume, sfx, textSpeed } under the key "utente".
//       Manual save slots need no schema change: they are just more records
//       in "saves" with a different slot name.
//       Later fields need no new version either: "hints" (6/12/2026) is just
//       one more property of the same record; App.jsx merges the record over
//       its defaults, so a record saved before then gets hints: true.

const DB_NAME    = "memento-db";
const DB_VERSION = 3;
const STORE      = "saves";
const SETTINGS   = "settings";
const SETTINGS_KEY = "utente";

// One shared connection, opened lazily. Reusing it avoids opening a new
// connection per call (the v1 code never closed them, and open connections
// block future version upgrades).
let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    // Runs only when the stored DB is older than DB_VERSION (or missing).
    // It's the ONLY place where the schema may change, and it runs inside a
    // special "versionchange" transaction: req.transaction.
    req.onupgradeneeded = (e) => {
      const db = req.result;
      const oldVersion = e.oldVersion; // 0 = brand-new database

      // v0 → v1: create the store
      if (oldVersion < 1) {
        db.createObjectStore(STORE, { keyPath: "slot" });
      }

      // v1 → v2: saves switch from array index to node id.
      // v1 saves point into the old demo story (laboratory), which no longer
      // exists, so there's nothing sensible to map them to: delete them.
      // (If the story were the same, here we'd rewrite each record instead,
      //  e.g. record.nodeId = oldIds[record.nodeIdx]; cursor.update(record).)
      if (oldVersion >= 1 && oldVersion < 2) {
        const store = req.transaction.objectStore(STORE);
        store.openCursor().onsuccess = (ev) => {
          const cursor = ev.target.result;
          if (!cursor) return; // done
          if (typeof cursor.value.nodeIdx === "number") cursor.delete();
          cursor.continue();
        };
      }

      // v2 → v3: a store for the settings. No keyPath ("out-of-line" key):
      // there is a single record, so the key is passed by hand to put/get.
      // Existing saves are untouched.
      if (oldVersion < 3) {
        db.createObjectStore(SETTINGS);
      }
    };

    req.onsuccess = () => {
      const db = req.result;
      // Another tab wants a newer version: close so we don't block it,
      // the next call will reopen.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
    req.onblocked = () => {
      console.warn("IndexedDB upgrade blocked: close other Memento tabs.");
    };
  });

  return dbPromise;
}

// Helper: run one request in a transaction on `storeName`, resolve when the
// transaction commits (not just when the request succeeds), so a resolved
// write is durable.
async function withStore(storeName, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx  = db.transaction(storeName, mode);
    const req = fn(tx.objectStore(storeName));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror    = () => reject(tx.error);
    tx.onabort    = () => reject(tx.error);
  });
}

// ── Public API ────────────────────────────────────────────────

/** Save progress to a named slot (upsert). */
export async function saveGame(slot, { nodeId, inventory, flags }) {
  return withStore(STORE, "readwrite", (store) =>
    store.put({ slot, nodeId, inventory, flags, timestamp: Date.now() })
  );
}

/** Load a save by slot. Returns the record or null if not found. */
export async function loadGame(slot) {
  const r = await withStore(STORE, "readonly", (store) => store.get(slot));
  return r ?? null;
}

/** List all saves (autosave included), sorted by most recent first. */
export async function listSaves() {
  const all = await withStore(STORE, "readonly", (store) => store.getAll());
  return (all ?? []).sort((a, b) => b.timestamp - a.timestamp);
}

/** Delete a specific save slot (e.g. "autosave" on "New Game"). */
export async function deleteSave(slot) {
  return withStore(STORE, "readwrite", (store) => store.delete(slot));
}

/** Wipe every save, manual slots included. */
export async function clearAllSaves() {
  return withStore(STORE, "readwrite", (store) => store.clear());
}

// ── Settings (v3) ─────────────────────────────────────────────

/** Store the settings object (volume, sfx, textSpeed) under one fixed key. */
export async function saveSettings(settings) {
  return withStore(SETTINGS, "readwrite", (store) => store.put(settings, SETTINGS_KEY));
}

/** The saved settings, or null on first run. */
export async function loadSettings() {
  const r = await withStore(SETTINGS, "readonly", (store) => store.get(SETTINGS_KEY));
  return r ?? null;
}
