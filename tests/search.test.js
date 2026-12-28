import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { parseCSV } from "../src/data.js";
import { createSearch, filterHits } from "../src/search.js";

const rows = parseCSV(readFileSync("public/companies.csv", "utf8"));
const search = createSearch(rows);
const contains = (q, target) => search(q).some((hit) => hit.row === target);
test("all registered names, former names and exact numbers", () => {
  expect(rows).toHaveLength(600);
  for (const row of rows) {
    expect(search(row.company_number.toLowerCase()).map((h) => h.row)).toEqual([
      row,
    ]);
    expect(contains(row.name, row)).toBe(true);
    if (row.old_name) expect(contains(row.old_name, row)).toBe(true);
  }
});
test("single missing character in each distinctive word across both name fields", () => {
  const misses = new Set();
  for (const row of rows) {
    for (const name of [row.name, row.old_name].filter(Boolean)) {
      const words = name.split(" ");
      for (const word of words.slice(0, 2)) {
        const typo = name.replace(word, word.slice(0, 2) + word.slice(3));
        if (!contains(typo, row)) misses.add(word);
      }
    }
  }
  expect([...misses]).toEqual([]);
});
test("number typos are marked as suggestions", () => {
  const id = rows[0].company_number;
  for (const q of [
    id.slice(1),
    id + "1",
    id.replace("UP", "PU"),
    id.replace("632", "639"),
  ]) {
    expect(search(q)[0]).toMatchObject({ row: rows[0], close: true });
  }
  expect(search("100685")[0].row.name).toMatch(/Manthan Logistics/);
});
test("near twins remain separate", () => {
  const hits = search("  MANTHAN   Logistics Pvt. Ltd. ");
  expect(hits.filter((h) => h.rank === 0)).toHaveLength(5);
  expect(filterHits(hits, "Telangana", "Active")).toHaveLength(2);
  expect(search("Manthn Logistics")).toHaveLength(7);
  expect(search("Chandkia Textiles")).toHaveLength(5);
});
test("former matches and current names both survive", () => {
  const hits = search("Indrayani Healthcare Private Limited");
  expect(hits.slice(0, 4).map((h) => h.former)).toEqual([
    false,
    false,
    true,
    true,
  ]);
  expect(
    search("Everlin Foods Pvt Ltd").some(
      (h) => h.former && h.row.company_number === "U91543WB1991PTC100411",
    ),
  ).toBe(true);
});
test("every filter combination", () => {
  for (const state of new Set(rows.map((r) => r.state))) {
    for (const status of new Set(rows.map((r) => r.status))) {
      const expected = rows.filter(
        (r) => r.state === state && r.status === status,
      );
      expect(filterHits(search(""), state, status).map((h) => h.row)).toEqual(
        expected,
      );
    }
  }
  expect(filterHits(search("  "), "Karnataka", "Active")).toHaveLength(35);
});
test("invalid input and broken data", () => {
  for (const q of [
    "!!!",
    "x".repeat(2000),
    "qwerty Private Limited",
    "zzz123xyz",
  ])
    expect(search(q)).toEqual([]);
  expect(() => parseCSV("<html>missing</html>")).toThrow();
});
test("a digit mistyped inside a name does not force number search", () => {
  expect(search("Manth4n Logistics")).toHaveLength(7);
});
