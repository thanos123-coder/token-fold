# Token Fold

Reconcile a farmers’ market token desk with vendor returns and the prior day’s outstanding tokens by denomination.

At market close you compare desk counts and vendor bags with outstanding tokens. Start with 20 tokens outside the desk, issue 12, accept two customer refunds and receive 18 from vendors. Twelve should remain in circulation.

## Test possible recounts independently

Added separate closing, issue, refund and bag recounts that balance physical stock and keep circulation nonnegative. Checking Green 5 bag B12 for two tokens leaves nine outstanding. Checking a closing count of 38 instead leaves ten outstanding.

Added a denomination check for whether a closing recount alone can reconcile the recorded transactions and outstanding tokens.

![Token Fold offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `recountChecks` in Results. For each denomination compare recorded and checkFor against the source record. The outstanding column shows circulation if that single quantity changes. Never add alternative changes together.

Use balanceChecks to compare openingPool and recordedClosingTotal. When closingRecountSufficient is false, read reason before checking other records.

The checks cannot identify the cause and do not test opening balances or multiple simultaneous errors. The opening pool is treated as fixed. The check cannot identify an omitted transaction or decide which source record is wrong.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**A recount finds another green token** — Bag B12 contains two green tokens. Seven green vendor returns bring expected stock to 39, matching the count and leaving nine in circulation.

Choose **Compare examples** to load the second case and inspect `reconciliation`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Use the recount table to check each bag by denomination. The desk difference repeats on every bag of that denomination, so count it only once.

## Input reference

- **`desk`** · Use one row per denomination code. Enter opening for starting desk stock, outstanding for prior circulation, issued for customer issues, refunded for returns from customers and counted for closing desk stock including collected vendor bags. All figures count physical tokens.
  
  Headers — `denomination`, `opening`, `outstanding`, `issued`, `refunded`, `counted`
- **`bags`** · Use one row per bag and denomination pair with bag code, vendor alias, denomination linked to desk and tokens as a whole count. A bag belongs to one vendor.
  
  Headers — `bag`, `vendor`, `denomination`, `tokens`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `reconciliation` · 2 sample rows
- `vendorTotals` · 3 sample rows
- `exceptions` · 1 sample rows
- `recount` · 4 sample rows
- `recountChecks` · 5 sample rows
- `balanceChecks` · 2 sample rows

First row of `recountChecks` from the included example

```json
{
  "denomination": "Green 5",
  "field": "counted",
  "bag": "",
  "vendor": "",
  "recorded": 39,
  "checkFor": 38,
  "change": -1,
  "outstanding": 10,
  "status": "Independent check only"
}
```

Inspect reconciliation by denomination. Use vendorTotals to trace disputed counts and exceptions to prioritize recounts. Correct one bag count and see both balances change before closing the ledger.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv recountChecks
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace desk=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `token-fold --demo`. Remove it with `npm uninstall --global token-fold`.

## Method and limits

Sum bags by denomination. Expected closing stock equals opening minus issues plus refunds and bag returns. Subtract expected from counted for the desk difference. Subtract refunds and bags from prior circulation plus issues for ending circulation. Flag negative balances and nonzero count differences separately.

Counts are independent across token types. Enter only a period with no unrecorded stock additions or withdrawals. A discrepancy alone establishes no reason for the mismatch.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
