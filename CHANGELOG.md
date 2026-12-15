# Changes

## 0.2.0 · 15 December 2026

Added separate closing, issue, refund and bag recounts that balance physical stock and keep circulation nonnegative.

Checking Green 5 bag B12 for two tokens leaves nine outstanding. Checking a closing count of 38 instead leaves ten outstanding.

Added a denomination check for whether a closing recount alone can reconcile the recorded transactions and outstanding tokens.

A desk with ten opening tokens, none outstanding and one refund can count eleven and still have negative circulation. A closing recount alone cannot reconcile it.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Reconcile a farmers’ market token desk with vendor returns and the prior day’s outstanding tokens by denomination. Includes offline editing, example inputs, CLI, result exports and automated checks.
