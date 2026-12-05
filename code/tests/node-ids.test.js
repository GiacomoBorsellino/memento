// tests/node-ids.test.js — The node id scheme (scripts/node-ids.js). npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeNodeId, nextNodeId, parseNodeId, slugify } from "../scripts/node-ids.js";

test("slugify: readable words from a title, no accents, articles or single letters", () => {
  assert.equal(slugify("Il dipinto di J. Moonshine"), "dipinto_moonshine");
  assert.equal(slugify("Il chiavistello dell'archivio"), "chiavistello_archivio");
  assert.equal(slugify("St. Saviour's Church"), "st_saviour_church");
  assert.equal(slugify("Collin Street 6"), "collin_street_6");
  assert.equal(slugify("Perché è così?"), "perche_cosi");
  assert.equal(slugify("La tomba di Vivienne McRoey", 2), "tomba_vivienne");
  assert.equal(slugify(""), "nodo");
});

test("parseNodeId / makeNodeId: C<chapter>_<number>_<text>", () => {
  assert.deepEqual(parseNodeId("C2_16_tomba_brian_ormonde"), { chapter: 2, number: 16, text: "tomba_brian_ormonde" });
  assert.equal(makeNodeId(1, 7, "dipinto_moonshine"), "C1_07_dipinto_moonshine");
  assert.equal(makeNodeId(1, 123, "x"), "C1_123_x");
  for (const bad of ["S04B", "C1_7_dipinto", "C1_07_Dipinto", "C1_07_", "C1_07_a__b", "C1_07"]) {
    assert.equal(parseNodeId(bad), null, bad);
  }
});

test("nextNodeId: the next free number of that chapter, never reused", () => {
  const ids = ["C1_00_presentazione", "C1_01_risveglio", "C1_05_hall", "C2_00_presentazione", "C2_03_padre_sean"];
  assert.equal(nextNodeId(ids, 1, "Il vicolo"), "C1_06_vicolo"); // after the highest, even with gaps
  assert.equal(nextNodeId(ids, 2, "La cripta"), "C2_04_cripta");
  assert.equal(nextNodeId(ids, 3, "Capitolo 3"), "C3_00_capitolo_3"); // a new chapter starts at 00
});
