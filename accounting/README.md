# Ledger Lab

A browser-based journal entry review prototype for accounting learners, built with AI assistance. No live AI model or backend is connected.

## Try it

- Intended GitHub Pages URL: https://koff6199-lab.github.io/accounting/ (requires active Pages deployment).
- Local: open `index.html` in a modern browser.

## Features

- Paste up to 500 spreadsheet rows in three tab-separated columns: Account, Debit, Credit. Omit the header and use a single currency.
- Check total debits, total credits and their difference using integer cents.
- Flag possible duplicate rows, rows with both sides populated and zero-value rows.
- Generate an optional prompt for Grok or other language models using totals and flags only. Copy manually; no automatic transmission.

## Example

```text
Cash	1000.00	0
Sales revenue	0	1000.00
Office supplies	80.50	0
Cash	0	80.50
```

Expected totals: debit 1080.50, credit 1080.50, difference 0.00.

## Testing and limitations

Logic checks performed during development covered balanced and unbalanced batches, duplicate and two-sided rows, zero rows, decimal precision, invalid amounts, and blank debit/credit fields. Browser rendering, clipboard permissions and production Pages deployment have not been independently tested.

A balanced batch does not establish that each journal entry is correct. Exception flags are review indicators rather than audit findings. Use only non-sensitive or synthetic data when sharing prompts with third-party AI services.

## Roadmap

- Add transaction-level grouping and review.
- Improve import validation and accessibility testing.
- Explore a server-side Grok API integration without exposing API keys in the browser.
