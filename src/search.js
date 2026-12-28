import Fuse from "fuse.js";

export const MAX_LENGTH = 120;

export function normalize(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\bpvt\b/g, "private")
    .replace(/\bltd\b/g, "limited");
}

// Exactly one substitution, missing/extra character or adjacent swap.
function oneEdit(a, b) {
  if (a.length > b.length) return oneEdit(b, a);
  if (b.length - a.length > 1 || a === b) return false;
  let j = 0;
  while (a[j] === b[j]) j++;
  if (a.length < b.length) return a.slice(j) === b.slice(j + 1);
  return (
    a.slice(j + 1) === b.slice(j + 1) ||
    (a[j] === b[j + 1] &&
      a[j + 1] === b[j] &&
      a.slice(j + 2) === b.slice(j + 2))
  );
}

function numberMatch(row, id) {
  const number = row.company_number;
  if (id.length >= 20 && oneEdit(id, number))
    return { row, rank: 2, close: true };
  if (number.includes(id)) return { row, rank: 1 };
}

// Each query word must match in the same name. Shared legal suffixes
// alone cannot rescue an unrelated company.
function nameMatch(field, query, terms, former) {
  if (!field) return;
  const { text, words } = field;
  const extra = former ? 1 : 0;
  if (text === query) return { rank: extra, former };
  if (text.startsWith(query)) return { rank: 2 + extra, former };
  if (
    text.includes(query) ||
    text.replaceAll(" ", "").includes(query.replaceAll(" ", ""))
  )
    return { rank: 4 + extra, former };

  const remaining = [...words];
  let edits = 0;
  let likelyTypo = false;
  for (const { word, near } of terms) {
    let index = remaining.findIndex((w) => w.startsWith(word));
    if (index < 0) {
      index = remaining.findIndex((w) => near.has(w));
      if (index < 0) return;
      edits++;
    }
    // A shortened last word can still be in progress. A single missing
    // letter before another word ("Everlin Foods") suggests a typo.
    // This hint affects the label only, never eligibility or rank.
    if (
      remaining[index].length === word.length + 1 &&
      word.length >= 3 &&
      !query.endsWith(" " + word) &&
      terms.length > 1
    ) likelyTypo = true;
    remaining.splice(index, 1);
  }
  return { rank: 6 + edits * 2 + extra, former, close: edits > 0 || likelyTypo };
}

// Keep the first appearance of each group and CSV order within a group.
function groupTies(hits) {
  const groups = new Map();
  for (const hit of hits.sort((a, b) => a.rank - b.rank)) {
    const key = hit.rank + ":" + hit.row.name;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(hit);
  }
  return Array.from(groups.values()).flat();
}

// Only retry a failed name search. Require a name before a possible
// legal suffix so a stray short word cannot match every company.
function repairSuffix(query) {
  const words = query.split(" ");
  const last = words.length - 1;
  if (last < 1) return query;
  if (oneEdit(words[last], "ltd")) words[last] = "limited";
  const pos = words[last] === "limited" ? last - 1 : last;
  if (pos > 0 && oneEdit(words[pos], "pvt")) words[pos] = "private";
  return words.join(" ");
}

// Compare complete word groups so a typo in a joined name can match
// without requiring the user to type the registered legal suffix.
function joinedMatch(field, query, former) {
  if (!field) return;
  const { words } = field;
  for (let start = 0; start < words.length - 1; start++) {
    let joined = words[start];
    for (let end = start + 1; end < words.length; end++) {
      joined += words[end];
      if (joined.length > query.length + 1) break;
      if (oneEdit(query, joined)) return { rank: former ? 9 : 8, former };
    }
  }
}

export function createSearch(rows) {
  const byNumber = new Map();
  const vocabulary = new Set();
  function prepare(value) {
    if (!value) return;
    const text = normalize(value);
    const words = text.split(" ");
    words.forEach((word) => vocabulary.add(word));
    return { text, words };
  }
  const index = rows.map((row) => {
    byNumber.set(row.company_number, row);
    return { row, current: prepare(row.name), old: prepare(row.old_name) };
  });
  const fuse = new Fuse([...vocabulary], {
    threshold: 0.35,
    ignoreLocation: true,
  });
  function alternatives(word) {
    const near = new Set();
    if (word.length >= 3 && word.length <= 24) {
      for (const { item } of fuse.search(word)) {
        if (oneEdit(word, item)) near.add(item);
      }
      // A swap can count as two edits in Fuse, especially on short words.
      for (const item of vocabulary) {
        if (item.length === word.length && oneEdit(word, item)) near.add(item);
      }
    }
    return { word, near };
  }

  return function search(raw) {
    if (raw.length > MAX_LENGTH) return [];
    if (!raw.trim()) return rows.map((row) => ({ row, rank: 0 }));
    const query = normalize(raw);
    if (!query) return [];
    if (
      /^\d+$/.test(query) ||
      (query.match(/\d/g) || []).length >= 2 ||
      /^u\d/.test(query)
    ) {
      const id = query.replaceAll(" ", "").toUpperCase();
      if (byNumber.has(id)) return [{ row: byNumber.get(id), rank: 0 }];
      return rows.map((row) => numberMatch(row, id)).filter(Boolean);
    }
    const hits = findNames(query);
    if (hits.length) return hits;

    const repaired = repairSuffix(query);
    if (repaired !== query) return findNames(repaired, true);
    if (!query.includes(" ") && query.length >= 6)
      return findNames(query, true, true);
    return [];
  };

  function findNames(query, corrected = false, joined = false) {
    const terms = joined ? [] : query.split(" ").map(alternatives);
    const check = (field, former) => joined
      ? joinedMatch(field, query, former)
      : nameMatch(field, query, terms, former);
    const hits = [];
    for (const { row, current, old } of index) {
      const a = check(current, false);
      const b = check(old, true);
      const best = !a || (b && b.rank < a.rank) ? b : a;
      if (best) {
        if (corrected) best.close = true;
        const match = best.close ? "Close" : best.rank < 2 ? "Exact" : "Partial";
        hits.push({ row, ...best, match });
      }
    }
    return groupTies(hits);
  }
}

export function filterHits(hits, state, status) {
  return hits.filter(
    ({ row }) =>
      (!state || state === row.state) && (!status || status === row.status),
  );
}
