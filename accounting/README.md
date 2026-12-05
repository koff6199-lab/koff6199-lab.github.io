# Ledger Lab · v0.9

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
- Structured exception review, source-row references and exportable review workpapers.
- Classified balance sheet and income statement with six financial ratios and CSV export.

## Example

Paste tab-separated data from a spreadsheet, without a header. Use one currency. Three columns (Account, Debit, Credit) also work, but do not support entry-level balance checks.

```text
J001	Cash	1000.00	0
J001	Sales revenue	0	1000.00
J002	Office supplies	80.50	0
J002	Cash	0	80.50
```

Expected result: 4 rows, 2 journal entries, debit and credit both 1,080.50, difference 0.00.

## Quick start

1. Open the browser version and choose **Balanced example** to see a working example.
2. Paste rows copied from Excel or another spreadsheet into **Journal entries**, or import a UTF-8 `.tsv` or `.txt` file (up to 1 MB).
3. Choose **Review entries** and inspect the totals, flags and account movement summary. Use **Exception example** to explore an offsetting-error case.
4. Use **Export CSV** to save the account movement report locally.
5. Build the trial balance and complete the exception review workpaper as needed.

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

## Audit screening workspace

The separate audit workspace processes up to 5,000 journal records (1 MB UTF-8 CSV or TSV) locally. Download the template or load the synthetic example, set the reporting period and screening parameters, then run screening. Grouping is by exact entry ID. Each flag and sample item retains the data-record ordinal (headers and blank records excluded).

| Rule | Indicator |
| --- | --- |
| A01 | Larger of entry debit or credit total meets the user threshold |
| A02 | Posting date lies in the final configured calendar days of the period |
| A03 | Provided local posting timestamp falls on a weekend or outside configured hours |
| A04 | Posting date outside the reporting period |
| A05 | Matching vendor, invoice and explicit positive payment amount across different payment references |
| A06 | User-configured account names appear on opposite sides of the same entry |
| A07 | Entry debit and credit totals differ |
| A08 | Payment reference repeated across separate entry IDs |

These are screening indicators; they are not proven errors or fraud. Weekend means Saturday/Sunday, and the timestamp must use source-local time. Missing timestamps or payment fields limit coverage, which is reported separately. Source record numbers do not necessarily equal physical spreadsheet row numbers. Related duplicate IDs are limited to ten previews per flag.

Select entries using deterministic seeded random selection without replacement or targeted largest-entry selection. The latter is not representative. Neither method supplies a sample-size justification, confidence level, extrapolation or audit opinion. The seed and selection method are recorded in the workpaper.

Export the audit workpaper to CSV with rule parameters, population totals, coverage, findings, notes and selected entries. No automatic persistence or upload occurs. The audit workspace is separate from the 500-row financial workspace and is not saved in its project JSON.

[Audit input specification and limitations](docs/audit.md)

## Workspace navigation

The overview shows calculated results for the current session, including the initial synthetic journal example. Use the sidebar to switch between audit screening, journal review, reconciliation, statements, analysis and workpapers without losing in-memory state. On smaller screens the navigation becomes a horizontally scrollable row. URLs support direct links to individual views; reloading still resets in-memory data. The audit workspace and financial project remain separate. The interface follows the system light/dark preference. No external fonts or UI runtime dependencies are required.

## Guided workflow

- Choose **Load financial example** to load a complete journal, opening balances and sample classification.
- Import journal and opening balances from UTF-8 CSV, TSV or TXT files. Recognized English or Chinese column headers are optional. Excel users can save the worksheet as CSV UTF-8 or paste tab-separated cells. Native XLSX files are not supported.
- Choose **Prepare classifications** for a dropdown list of account categories. **Use suggested categories** fills only recognized, unassigned names; verify all classifications. The advanced text mapping remains available.
- Choose **Generate all reports** to run reconciliation and statements together. Missing or invalid inputs block the affected reports.
- Use **Save project** to export journal, openings, mapping, metadata and current review decisions as a versioned JSON file. **Open project** validates the file and asks before replacing the workspace. Calculations are regenerated. Invalid financial drafts cannot be saved. The file is unencrypted; store it securely.

The interface remains in English. Data import recognizes selected Chinese headers and account names. All core operations are local.

## Account movement report

The report groups rows by exact, trimmed account name. Debit and credit movements are added separately, and net movement is shown on the appropriate side. For example, Cash with 1,000.00 debit and 80.50 credit has net debit movement of 919.50.

Opening balances, account classifications and prior-period transactions are not included. This report is not a complete trial balance or financial statement. Review spelling and account naming before relying on the grouping.

The CSV contains account names and amounts and is downloaded to your device. Keep it private. Formula-like account names are prefixed with an apostrophe as a spreadsheet safety precaution.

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
| Review documentation | Dispositions and evidence notes do not override failed calculation controls |

A zero difference is an arithmetic check only. It does not certify correct postings, complete opening balances, proper classifications or compliance with accounting standards.

## Exception review workpaper

Each journal exception includes a rule identifier, priority, original row number and the entry or account where applicable. Duplicate candidates also reference the first matching source row.

| Rule | Priority | Description |
| --- | --- | --- |
| J01 | High | Individual entry debit and credit mismatch |
| J02 | Review | Potential repeated journal line |
| J03 | Review | Debit and credit both populated |
| J04 | Review | Zero-value journal line |

Enter a report reference, period end and optional preparer name. Record the disposition and supporting explanation, then export the workpaper CSV. Non-open dispositions require a note. Re-running journal review or editing the journal clears dispositions; export your notes before doing so.

The workpaper records performed and unperformed checks separately. It contains self-reported review notes and an export timestamp from the device. It does not provide authenticated approvals, tamper-proof history or audit assurance.

## Financial statements

Use a single-currency, adjusted, unclosed ledger for one reporting period. Enter complete opening balances; income and expense accounts must open at zero. Do not include closing entries.

1. Check that the journal and each individual entry balance, and that opening balances reconcile.
2. Create a mapping template from the journal and opening accounts. Assign one category per account using the list shown in the workspace. Classification is explicit, not inferred.
3. Build the simplified income statement and balance sheet. Current-period profit is included in equity; contra-account signs are preserved.
4. Review the reconciliation difference, journal flags and ratio denominators before exporting.

Example mapping for the built-in balanced journal and openings:

```text
Cash	current_asset
Capital	equity
Office supplies	operating_expense
Sales revenue	revenue
```

The example produces revenue 1,000.00, net profit 919.50, assets 5,919.50 and equity 5,919.50. Net margin is 91.95%. Current ratio is unavailable because current liabilities are zero.

| Ratio | Calculation |
| --- | --- |
| Current ratio | Current assets / current liabilities |
| Debt-to-assets | Total liabilities / total assets |
| Debt-to-equity | Total liabilities / total equity |
| Gross margin | Gross profit / revenue |
| Operating margin | Operating profit / revenue |
| Net margin | Net profit / revenue |

Ratios with non-positive denominators are unavailable. The statements are simplified management reports; they do not establish compliance with a reporting standard. No cash flow statement or consolidation is included.

## Dashboard and comparative analysis

Generate statements to view revenue, gross profit, operating profit, net profit, assets, liabilities and equity. Bars represent absolute amounts on a shared scale; signed amounts remain visible.

Import an earlier saved project under **Period comparison**. Its statements are recalculated without replacing the current workspace. Confirm comparable entity, currency, accounting policies and period length before viewing or exporting the comparison. Where both dates are supplied, the prior period must precede the current one. Amount changes are current minus prior; growth is reported only when the prior amount is positive. Ratio movements are expressed in percentage points or multiples. No annualization or currency conversion is performed.

Use **Print / PDF** to open the browser print dialog for a formatted report of statements, ratios and any confirmed comparison. Select the browser's PDF destination if available. The report includes self-entered metadata and a device timestamp, not formal approval. Prior comparison files are held in memory only and are not included in the saved current project.

### Review workflow

Download a CSV template for journal or opening balances from the corresponding input section. Filter exceptions by rule, disposition or search text; exported workpapers retain all exceptions, including those hidden by filters.

## Run locally

Open `index.html` in a modern browser. Core financial calculations and exports run without a server, account or credentials.

## Tests

From the repository root, with Node.js 22 and Python 3.9 or later:

```sh
node --test accounting/test_ledger.cjs
python3 -m unittest discover -s accounting -p 'test_server.py'
```

The suite contains 86 journal-engine and reporting cases and 7 mocked backend cases. [GitHub Actions](https://github.com/koff6199-lab/koff6199-lab.github.io/actions/workflows/ledger-tests.yml) is configured to run both suites on accounting changes. Unit tests run offline. Browser test setup downloads Playwright and browser binaries. Check the workflow results for CI status.

### Browser regression tests

```sh
cd accounting
npm install
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
```

The suite starts a loopback server and checks desktop Chromium, desktop Firefox and mobile-emulated WebKit. See [architecture and test coverage](docs/architecture.md) for module boundaries and limitations.

## Limitations

The logic suite covers offsetting entry imbalances, duplicate scoping, decimal precision, blank fields, row limits, invalid inputs, account aggregation, CSV escaping, summary privacy, opening balance validation and trial balance roll-forward. Browser regression tests cover representative user workflows; see the current CI run for results. Live optional integration testing remains outstanding.

Balance checks and exception flags are review indicators, not professional audit findings. Use synthetic or non-sensitive data when experimenting.
