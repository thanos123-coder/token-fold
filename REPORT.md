# Token Fold

Community operations · Product report · Version 0.2.0 · 15 December 2026

**Reconcile a farmers’ market token desk with vendor returns and the prior day’s outstanding tokens by denomination.**

## Who would open it

At market close you compare desk counts and vendor bags with outstanding tokens. Start with 20 tokens outside the desk, issue 12, accept two customer refunds and receive 18 from vendors. Twelve should remain in circulation.

## Test possible recounts independently

The example desk has one more green token than the recorded transactions predict. Token Fold repeats that difference against every green bag. A clerk needs a way to test a suspected transcription error without adding those differences together or silently changing the closing record.

Added separate closing, issue, refund and bag recounts that balance physical stock and keep circulation nonnegative.

Select `recountChecks` in **Results**. For each denomination compare recorded and checkFor against the source record. The outstanding column shows circulation if that single quantity changes. Never add alternative changes together.

**Worked example** — Checking Green 5 bag B12 for two tokens leaves nine outstanding. Checking a closing count of 38 instead leaves ten outstanding.

## Research and comparison

* [Farmers Market Legal Toolkit · Crescent City case study](https://farmersmarketlegaltoolkit.org/case-studies/crescentcity/) — The market issues visually distinct types of tokens. A count discrepancy needs to be examined within its own denomination even when two types appear in one vendor’s bag.

* [Washington State Farmers Market Management Toolkit · Tracking tokens](https://www.wafarmersmarkettoolkit-org.wafarmersmarkets.org/wp-content/uploads/2016/10/Ch7EBT-Credit-Debit-Sept-2016-Final.pdf#page=13) — The guide tracks tokens on hand, distributed, returned and outstanding. A potential correction should balance the physical stock and leave a plausible number outside the desk.

The current recount view links a bag to the desk difference. An independent one-field reconciliation can translate that difference into quantities to verify on the original issue log, refund log, physical count or vendor slip.

## Design and verification for version 0.2

Add a list of hypothetical recounts. For each discrepancy show the field or bag, recorded quantity, quantity that would reconcile it, and resulting outstanding tokens. Explicitly label the alternatives as independent checks.

Calculate counted minus expected for each denomination. A single refund or bag entry would need to increase by that signed difference. Issues would need to decrease by it. A physical recount would need to equal expected stock. Recompute the ledger for each possibility from denomination totals, excluding negative counts and impossible circulation. Preserve the original exceptions even if no isolated explanation works.

**Check this case** — For Green 5 the recorded total predicts 38 but the desk reports 39. Checking B12 for two tokens instead of one gives nine outstanding. Checking a closing count of 38 leaves ten outstanding. If reducing a bag would make it negative, exclude that hypothesis. Blue 1 needs no recount.

Arithmetic cannot attribute an error to a vendor. Multiple errors, unrecorded additions and mistakes in the opening balance may require a separate investigation.

**Implementation limits** — The checks cannot identify the cause and do not test opening balances or multiple simultaneous errors.

## Follow-up review

Added a denomination check for whether a closing recount alone can reconcile the recorded transactions and outstanding tokens.

Use balanceChecks to compare openingPool and recordedClosingTotal. When closingRecountSufficient is false, read reason before checking other records.

**Regression case** — A desk with ten opening tokens, none outstanding and one refund can count eleven and still have negative circulation. A closing recount alone cannot reconcile it.

The opening pool is treated as fixed. The check cannot identify an omitted transaction or decide which source record is wrong.

## Alternate example · A recount finds another green token

Bag B12 contains two green tokens. Seven green vendor returns bring expected stock to 39, matching the count and leaving nine in circulation.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `reconciliation` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Use the recount table to check each bag by denomination. The desk difference repeats on every bag of that denomination, so count it only once.

## Why build a separate tool

Separate desk float, new issues, refunds, vendor redemption bags and outstanding circulation, then flag discrepancies in physical counts and impossible redemptions.

Try that task with [opensourcepos/opensourcepos](https://github.com/opensourcepos/opensourcepos) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`market token redemption stars:>=1000`](https://github.com/search?type=repositories&q=market+token+redemption+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`market token redemption in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=market+token+redemption+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 4 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`desk`** — Use one row per denomination code. Enter opening for starting desk stock, outstanding for prior circulation, issued for customer issues, refunded for returns from customers and counted for closing desk stock including collected vendor bags. All figures count physical tokens.

* **`bags`** — Use one row per bag and denomination pair with bag code, vendor alias, denomination linked to desk and tokens as a whole count. A bag belongs to one vendor.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Sum bags by denomination. Expected closing stock equals opening minus issues plus refunds and bag returns. Subtract expected from counted for the desk difference. Subtract refunds and bags from prior circulation plus issues for ending circulation. Flag negative balances and nonzero count differences separately.

## What to do with the result

Inspect reconciliation by denomination. Use vendorTotals to trace disputed counts and exceptions to prioritize recounts. Correct one bag count and see both balances change before closing the ledger.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`desk`** — `denomination` (string), `opening` (number), `outstanding` (number), `issued` (number), `refunded` (number), `counted` (number)

* **`bags`** — `bag` (string), `vendor` (string), `denomination` (string), `tokens` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`reconciliation`** · 2 → 2 rows. `denomination`, `opening`, `outstanding`, `issued`, `refunded`, `counted`, `redeemed`, `expected`, `difference`, `circulation`.

* **`vendorTotals`** · 3 → 3 rows. `vendor`, `denomination`, `tokens`, `bags`.

* **`exceptions`** · 1 → 0 rows. `denomination`, `issue`, `tokens`.

* **`recount`** · 4 → 4 rows. `bag`, `vendor`, `denomination`, `tokens`, `vendorTotal`, `deskDifference`.

* **`recountChecks`** · 5 → 0 rows. `denomination`, `field`, `bag`, `vendor`, `recorded`, `checkFor`, `change`, `outstanding`, `status`.

* **`balanceChecks`** · 2 → 2 rows. `denomination`, `openingPool`, `recordedClosingTotal`, `expectedDesk`, `circulation`, `closingRecountSufficient`, `checkClosingFor`, `reason`, `nextStep`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Counts are independent across token types. Enter only a period with no unrecorded stock additions or withdrawals. A discrepancy alone establishes no reason for the mismatch.

## Acceptance cases

The example leaves 12 outstanding. Thirty-one vendor returns with the same issues and refunds gives negative one outstanding and triggers an exception.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Desk and circulation reconcile independently for each token
* 31 vendor returns drive circulation below zero even when desk agrees
* Customers may leave tokens outstanding without vendor bags
* One bag cannot be credited to two vendors
* Replaying an exported workspace preserves the original rows and result
* Recount ties each bag and quantity to its own denomination
* The green closing count and B12 are independent hypotheses with different circulation
* Negative recounts and impossible circulation never become proposed edits
* Every suggested independent count replays to a balanced denomination
* An agreeing desk count cannot repair negative circulation or an impossible physical total

## Pilot before broader release

Compare a past closing worksheet with the calculated totals and time how long staff need to identify the first discrepancy.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
