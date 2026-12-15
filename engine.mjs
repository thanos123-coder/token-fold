function ok(test, message) {
  if (!test) throw new Error(message);
}
function label(value, field) {
  ok(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 120 &&
      !/[|\u0000-\u001f]/.test(value),
    field + " must be a nonblank label of at most 120 characters, without edge spaces or pipes",
  );
}
function whole(value, field, min = 0, max = 1000000) {
  ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    field + " must be a whole number between " + min + " and " + max,
  );
}
function key(...values) {
  return JSON.stringify(values);
}
function rows(data, table, fields, max, min = 0) {
  ok(
    Array.isArray(data) && data.length >= min && data.length <= max,
    table + " requires " + min + " to " + max + " rows",
  );
  let seen = new Set();
  for (const line of data) {
    for (const name of fields) label(line[name], table + "." + name);
    const id = fields.map((f) => line[f]).join("|");
    ok(!seen.has(id), "Duplicate " + table + " key " + id);
    seen.add(id);
  }
}

export const example = {
  desk: [
    { denomination: "Blue 1", opening: 50, outstanding: 20, issued: 12, refunded: 2, counted: 58 },
    { denomination: "Green 5", opening: 40, outstanding: 8, issued: 9, refunded: 1, counted: 39 },
  ],
  bags: [
    { bag: "B10", vendor: "Clover", denomination: "Blue 1", tokens: 11 },
    { bag: "B10", vendor: "Clover", denomination: "Green 5", tokens: 5 },
    { bag: "B11", vendor: "Maple", denomination: "Blue 1", tokens: 7 },
    { bag: "B12", vendor: "Clover", denomination: "Green 5", tokens: 1 },
  ],
};
export function analyze({ desk, bags }) {
  rows(desk, "desk", ["denomination"], 100, 1);
  rows(bags, "bags", ["bag", "denomination"], 5000);
  const returns = new Map(),
    owner = new Map(),
    vendors = new Map(),
    exceptions = [];
  for (const d of desk) {
    for (const f of ["opening", "outstanding", "issued", "refunded", "counted"]) whole(d[f], f);
    returns.set(d.denomination, 0);
  }
  for (const b of bags) {
    label(b.vendor, "vendor");
    whole(b.tokens, "tokens");
    ok(returns.has(b.denomination), "Unknown denomination for " + b.bag);
    ok(!owner.has(b.bag) || owner.get(b.bag) === b.vendor, "Bag assigned to different vendors " + b.bag);
    owner.set(b.bag, b.vendor);
    returns.set(b.denomination, returns.get(b.denomination) + b.tokens);
    const id = key(b.vendor, b.denomination),
      row = vendors.get(id) || { vendor: b.vendor, denomination: b.denomination, tokens: 0, bags: [] };
    row.tokens += b.tokens;
    row.bags.push(b.bag);
    vendors.set(id, row);
  }
  const reconciliation = desk.map((d) => {
    const redeemed = returns.get(d.denomination);
    const expected = d.opening - d.issued + d.refunded + redeemed;
    const difference = d.counted - expected,
      circulation = d.outstanding + d.issued - d.refunded - redeemed;
    function flag(issue, tokens) {
      exceptions.push({ denomination: d.denomination, issue, tokens });
    }
    if (expected < 0) flag("Negative desk balance", expected);
    if (circulation < 0) flag("Returns exceed circulation", circulation);
    if (difference !== 0) flag(difference > 0 ? "Desk over" : "Desk short", difference);
    return { ...d, redeemed, expected, difference, circulation };
  });
  const vendorTotals = [...vendors.values()].map((v) => ({ ...v, bags: v.bags.join("|") }));
  const closing = new Map(reconciliation.map((d) => [d.denomination, d]));
  const recount = bags.map((b) => ({
    ...b,
    vendorTotal: vendors.get(key(b.vendor, b.denomination)).tokens,
    deskDifference: closing.get(b.denomination).difference,
  }));
  // Solve the desk equation for one field at a time. Exclude explanations
  // that would require negative outside stock or a count outside input bounds.
  const recountChecks = [];
  for (const d of reconciliation) {
    const delta = d.difference;
    if (!delta && d.circulation >= 0) continue;
    const before = recountChecks.length;
    function propose(field, recorded, checkFor, b = null) {
      if (checkFor < 0 || checkFor > 1000000 || checkFor === recorded) return;
      const issued = field === "issued" ? checkFor : d.issued;
      const refunded = field === "refunded" ? checkFor : d.refunded;
      const redeemed = d.redeemed + (b ? checkFor - recorded : 0);
      const closing = field === "counted" ? checkFor : d.counted;
      const outstanding = d.outstanding + issued - refunded - redeemed;
      if (d.opening - issued + refunded + redeemed !== closing || outstanding < 0) return;
      recountChecks.push({
        denomination: d.denomination,
        field,
        bag: b?.bag ?? "",
        vendor: b?.vendor ?? "",
        recorded,
        checkFor,
        change: checkFor - recorded,
        outstanding,
        status: "Independent check only",
      });
    }
    propose("counted", d.counted, d.expected);
    propose("issued", d.issued, d.issued - delta);
    propose("refunded", d.refunded, d.refunded + delta);
    for (const b of bags)
      if (b.denomination === d.denomination) propose("tokens", b.tokens, b.tokens + delta, b);
    if (recountChecks.length === before)
      recountChecks.push({
        denomination: d.denomination,
        field: "",
        bag: "",
        vendor: "",
        recorded: "",
        checkFor: "",
        change: "",
        outstanding: "",
        status: "No single closing, issue, refund or bag check balances both counts",
      });
  }
  // A closing recount leaves circulation unchanged. Conservation fixes
  // both the total token pool and the only possible physical closing count.
  const balanceChecks = reconciliation.map((d) => {
    const pool = d.opening + d.outstanding;
    const canRecount = d.expected >= 0 && d.expected <= 1000000 && d.circulation >= 0;
    const reason =
      d.circulation < 0
        ? "Returns exceed available circulation"
        : d.expected < 0
          ? "Transactions require negative desk stock"
          : d.expected > 1000000
            ? "Closing count exceeds the input limit"
            : d.difference
              ? "Verify the closing count"
              : "Balanced";
    return {
      denomination: d.denomination,
      openingPool: pool,
      recordedClosingTotal: d.counted + d.circulation,
      expectedDesk: d.expected,
      circulation: d.circulation,
      closingRecountSufficient: canRecount,
      checkClosingFor: canRecount ? d.expected : "",
      reason,
      nextStep: canRecount
        ? d.difference
          ? "Verify physical stock"
          : "No discrepancy"
        : "Check transactions and opening balances before recounting",
    };
  });
  return { reconciliation, vendorTotals, exceptions, recount, recountChecks, balanceChecks };
}
