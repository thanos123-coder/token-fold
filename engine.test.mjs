import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";

test("desk and circulation reconcile independently for each token", () => {
  const r = analyze(example);
  assert.equal(r.reconciliation[0].circulation, 12);
  assert.equal(r.reconciliation[0].expected, 58);
  assert.equal(r.exceptions[0].tokens, 1);
  assert.equal(r.vendorTotals.find((v) => v.denomination === "Green 5").tokens, 6);
});
test("31 vendor returns drive circulation below zero even when desk agrees", () => {
  const x = structuredClone(example);
  x.bags[0].tokens = 24;
  x.desk[0].counted = 71;
  const r = analyze(x);
  assert.equal(r.reconciliation[0].difference, 0);
  assert.equal(r.exceptions[0].tokens, -1);
  assert.match(r.exceptions[0].issue, /circulation/);
});
test("customers may leave tokens outstanding without vendor bags", () => {
  const r = analyze({ ...example, bags: [] });
  assert.equal(r.reconciliation[0].circulation, 30);
});
test("one bag cannot be credited to two vendors", () => {
  const x = structuredClone(example);
  x.bags[0].vendor = "Other";
  assert.throws(() => analyze(x), /vendors/);
});

test("replaying an exported workspace preserves the original rows and result", () => {
  const copy = structuredClone(example);
  const first = analyze(copy);
  assert.deepEqual(copy, example);
  assert.deepEqual(analyze(JSON.parse(JSON.stringify(copy))), JSON.parse(JSON.stringify(first)));
});

test("Recount ties each bag and quantity to its own denomination", () => {
  const x = structuredClone(example);
  x.bags[3].tokens = 2;
  const rows = analyze(x).recount.filter((b) => b.denomination === "Green 5");
  assert.deepEqual(
    rows.map((b) => [b.bag, b.tokens, b.vendorTotal, b.deskDifference]),
    [
      ["B10", 5, 7, 0],
      ["B12", 2, 7, 0],
    ],
  );
});

test("The green closing count and B12 are independent hypotheses with different circulation", () => {
  const r = analyze(example);
  const bag = r.recountChecks.find((c) => c.bag === "B12"),
    desk = r.recountChecks.find((c) => c.field === "counted");
  assert.deepEqual([bag.checkFor, bag.outstanding, desk.checkFor, desk.outstanding], [2, 9, 38, 10]);
  assert.ok(r.recountChecks.every((c) => c.denomination === "Green 5"));
  assert.equal(r.reconciliation[1].difference, 1);
});
test("Negative recounts and impossible circulation never become proposed edits", () => {
  const x = structuredClone(example);
  x.desk[1].counted = 35;
  assert.ok(!analyze(x).recountChecks.some((c) => c.bag === "B12"));
  x.bags[0].tokens = 24;
  x.desk[0].counted = 71;
  assert.match(analyze(x).recountChecks.find((c) => c.denomination === "Blue 1").status, /No single/);
});
test("Every suggested independent count replays to a balanced denomination", () => {
  for (const counted of [20, 37, 39, 41, 98]) {
    const x = structuredClone(example);
    x.desk[1].counted = counted;
    for (const c of analyze(x).recountChecks) {
      assert.ok(c.field);
      const y = structuredClone(x);
      if (c.bag) y.bags.find((b) => b.bag === c.bag && b.denomination === c.denomination).tokens = c.checkFor;
      else y.desk[1][c.field] = c.checkFor;
      const r = analyze(y);
      assert.deepEqual(r.exceptions, []);
      assert.equal(r.reconciliation[1].circulation, c.outstanding);
    }
  }
});

test("An agreeing desk count cannot repair negative circulation or an impossible physical total", () => {
  const desk = [
    { denomination: "A", opening: 10, outstanding: 0, issued: 0, refunded: 1, counted: 11 },
    { denomination: "B", opening: 0, outstanding: 0, issued: 3, refunded: 0, counted: 0 },
    { denomination: "C", opening: 1000000, outstanding: 2, issued: 0, refunded: 2, counted: 1000000 },
    { denomination: "D", opening: 40, outstanding: 8, issued: 9, refunded: 1, counted: 39 },
  ];
  const r = analyze({ desk, bags: [] });
  assert.deepEqual(
    r.balanceChecks.map((t) => [t.closingRecountSufficient, t.checkClosingFor]),
    [
      [false, ""],
      [false, ""],
      [false, ""],
      [true, 32],
    ],
  );
  assert.equal(r.balanceChecks[0].openingPool, r.balanceChecks[0].recordedClosingTotal);
  assert.match(r.balanceChecks[0].reason, /circulation/);
});
