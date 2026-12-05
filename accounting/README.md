# Ledger Lab · v0.3

A local-first financial reconciliation workspace for accounting education and prototyping. Built with AI assistance.

[Try the browser version](https://koff6199-lab.github.io/accounting/) · [Project portfolio](https://koff6199-lab.github.io/portfolio/)

## What it checks

- Batch debit and credit totals using integer cents.
- Individual journal entry balances when an entry ID is supplied.
- Possible duplicate lines, two-sided lines and zero amounts.
- Account-level debit and credit movements, net movements and CSV export.
- Local UTF-8 TSV import and built-in balanced / exception examples.
- Opening balances, period movements and closing trial balance by account.
- CSV exports for the trial balance and journal exception log.
- Optional Grok review of summary totals and flags, without transmitting account names or raw rows.

## Example

Paste tab-separated data from a spreadsheet, without a header. Use one currency. Three columns (Account, Debit, Credit) also work, but do not support entry-level balance checks.

```text
J001	Cash	1000.00	0
J001	Sales revenue	0	1000.00
J002	Office supplies	80.50	0
J002	Cash	0	80.50
```

Expected result: 4 rows, 2 journal entries, debit and credit both 1,080.50, difference 0.00.

## Quick start (no API key)

1. Open the browser version and choose **Balanced example** to see a working example.
2. Paste rows copied from Excel or another spreadsheet into **Journal entries**, or import a UTF-8 `.tsv` or `.txt` file (up to 1 MB).
3. Choose **Review entries** and inspect the totals, flags and account movement summary. Use **Exception example** to explore an offsetting-error case.
4. Use **Export CSV** to save the account movement report locally.
5. Optionally choose **Generate prompt** and copy it into a language model yourself. Nothing is submitted automatically.

### Input format

| Column | Meaning |
| --- | --- |
| Entry ID (optional) | Repeat the same ID for every line in one journal entry. |
| Account | Non-empty account name. |
| Debit | Non-negative amount, up to two decimal places; blank counts as zero. |
| Credit | Same format as debit. |

Do not include headers, commas, currency symbols or negative amounts. Use a single currency, up to 500 rows. Each row must have the same number of columns.

### Example: why entry IDs matter

```text
A	Cash	100	
B	Revenue		100
```

The batch balances, but both entries are unbalanced individually. Ledger Lab flags both. This illustrates why a zero batch difference is not sufficient evidence of correct postings.

## Account movement report

The report groups rows by exact, trimmed account name. Debit and credit movements are added separately, and net movement is shown on the appropriate side. For example, Cash with 1,000.00 debit and 80.50 credit has net debit movement of 919.50.

Opening balances, account classifications and prior-period transactions are not included. This report is not a complete trial balance or financial statement. Review spelling and account naming before relying on the grouping.

The CSV contains account names and amounts and is downloaded to your device. Keep it private. Formula-like account names are prefixed with an apostrophe as a spreadsheet safety precaution. The optional Grok summary excludes account names and raw entries.

## Period reconciliation

1. Review journal rows for the period. Supply entry IDs for transaction-level balance checks.
2. In **Trial balance**, paste opening balances as three tab-separated columns (account, opening debit, opening credit), without a header.
3. Build the trial balance. Review both opening and closing differences and the journal exceptions.
4. Export the trial balance and journal exception log for independent review.

Example opening balances:

```text
Cash	5000	
Capital		5000
```

Using the balanced journal example above, closing cash is 5,919.50 debit, office supplies 80.50 debit, sales revenue 1,000.00 credit and capital 5,000.00 credit. Closing totals are 6,000.00 on each side.

### Reconciliation controls

| Control | Behavior |
| --- | --- |
| Amount precision | Integer cents; two decimal places; no silent rounding |
| Opening balances | Unique exact account names; one balance side per account |
| Roll-forward | Opening net balance + period debit − period credit |
| Completeness | Accounts omitted from openings are assumed to open at zero; user must supply all material balances |
| Exception log | Source row numbers identify potential journal issues; CSV export contains journal flags |
| Data handling | Browser-local processing; reports contain financial data and should be stored securely |
| Model handoff | Only the original journal summary is sent in optional local Grok mode; opening balances and account-level reports are excluded |

A zero difference is an arithmetic check only. It does not certify correct postings, complete opening balances, proper classifications or compliance with accounting standards.

## Run locally

Open `index.html` in a modern browser to use the offline checks and copy a review prompt.

### Optional Grok API

The browser version on GitHub Pages remains static. For direct Grok calls, use the local Python backend (`server.py`, Python 3.9+; no packages required).

1. Create your own API key at [xAI Console](https://console.x.ai/) and check API credit availability.
2. Clone or download this repository and open a terminal at its root.
3. Set `XAI_API_KEY` in your local environment. Do not commit it or put it in HTML.

macOS/Linux (Bash):

```bash
read -rs -p "xAI API key: " XAI_API_KEY; echo
export XAI_API_KEY
python3 accounting/server.py
```

Windows PowerShell (input is masked; kept only in this process environment):

```powershell
$secret = Read-Host "xAI API key" -AsSecureString
$env:XAI_API_KEY = [System.Net.NetworkCredential]::new("", $secret).Password
python accounting/server.py
```

Open http://127.0.0.1:8765/accounting/ and click **Send summary to Grok**. Each request requires confirmation and may incur API charges. The default model is `grok-4.7`; set `XAI_MODEL` to another supported model if needed. See [Grok API docs](https://docs.x.ai/developers/quickstart).

The server uses the xAI Responses API, explicitly labels totals as integer cents, and requests that responses not be stored for later retrieval (this does not guarantee zero provider retention). The server binds only to loopback, checks the request origin and accepts a restricted summary schema. It is not intended for public hosting. No API key is included in this repository. Direct calls have not yet been tested against a funded API account.

## Tests

From the repository root, with Node.js 22 and Python 3.9 or later:

```sh
node --test accounting/test_ledger.cjs
python3 -m unittest discover -s accounting -p 'test_server.py'
```

The suite contains 44 journal-engine and reporting cases and 7 mocked backend cases. [GitHub Actions](https://github.com/koff6199-lab/koff6199-lab.github.io/actions/workflows/ledger-tests.yml) is configured to run both suites on accounting changes. No API key, network call to Grok or paid request is required. Check the workflow results for CI status.

## Limitations

The logic suite covers offsetting entry imbalances, duplicate scoping, decimal precision, blank fields, row limits, invalid inputs, account aggregation, CSV escaping, summary privacy, opening balance validation and trial balance roll-forward. Full browser and live API integration testing remain outstanding.

Balance checks and exception flags are review indicators, not professional audit findings. Use synthetic or non-sensitive data for external AI review.
