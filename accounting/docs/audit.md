# Audit data specification

UTF-8 CSV or TSV, optional exact English header, 11 columns in this order. One currency; 1–5,000 nonblank records, up to 1 MB. No XLSX support.

| Field | Requirement |
| --- | --- |
| Entry ID | Required; unique identifier of a complete journal entry, repeated for each line |
| Posting date | Required YYYY-MM-DD; identical within entry |
| Posted at | Optional local YYYY-MM-DDTHH:MM, no timezone conversion |
| Account | Required exact name |
| Debit | Nonnegative amount, up to two decimals, blank = zero |
| Credit | Nonnegative amount, up to two decimals, blank = zero |
| Prepared by | Optional preparer identifier |
| Vendor | Optional vendor identifier |
| Invoice | Optional invoice identifier |
| Payment ref | Optional actual payment identifier |
| Payment amount | Optional explicit single payment amount, not inferred from journal lines |

Metadata may appear once per entry or repeat consistently. Conflicts are rejected. One debit or credit side per line. Single-currency data only. Use one entry ID per complete entry; split or reused IDs can distort analysis. Payment screening assumes at most one payment per entry, with reliable vendor and invoice identifiers. Multiple-payment entries require separate preprocessing and reconciliation. Payment and account-pair matching is case-insensitive. Related ID previews are bounded, and all flagged entries remain exportable.

## Interpretation

Entry values are the larger debit or credit total, not both added together. Period-end screening includes the last N calendar days; source timestamp checks use Saturday/Sunday and user-configured same-day hours. The rule does not establish actual business calendars or authorization. A configured account pair only indicates co-occurrence on opposite sides; it cannot prove direct line allocation.

The screening population is the supplied extract, not a verified complete general ledger. The tool reports debit, credit and difference but cannot independently reconcile a source-system control total. Source files and exported workpapers must be retained securely, and notes are user-entered rather than authenticated approvals. Selection is reproducible by entry ID, seed and population; random selection is not a prescribed statistical audit methodology.

No source data, notes or audit results leave the browser through this workspace. No encrypted storage, audit file persistence, immutable history or assurance certification is provided. Use the CSV workpaper and retain the source extract separately.
