# Architecture

Ledger Lab is a local-first, single-user financial review prototype. The static application has no runtime package dependencies.

| File | Responsibility |
| --- | --- |
| `index.html` | Semantic workspace markup |
| `styles.css` | Responsive presentation, light and dark color schemes |
| `engine.js` | Deterministic journal validation, account movements, trial balance, CSV and review workpapers |
| `statements.js` | Explicit account mapping, income statement, balance sheet and ratio calculations |
| `app.js` | DOM events, report rendering, import/export and transient state |
| `server.py` | Optional loopback HTTP server; allowlisted assets and experimental external review adapter |
| `test_ledger.cjs` | Node unit and regression tests against the exported calculation functions |
| `test_server.py` | Offline Python adapter tests |
| `browser/workspace.spec.cjs` | Playwright user-workflow tests |

The calculation and statement modules expose frozen API objects for browser use and CommonJS exports for Node tests. Neither module reads the DOM or sends network requests. Integer-cent calculations preserve exact two-decimal amounts within the documented input limits. Financial classification requires complete explicit mappings; the statement generator rejects unbalanced journals and nominal opening balances.

## Verification

Run the commands in the main README. The CI workflow separates calculation / adapter checks from browser checks. Browser projects use Chromium, Firefox and mobile-emulated WebKit; these are representative automated regression checks, not exhaustive coverage or real-device certification.

## Security and data boundaries

Financial source data and review notes are kept in browser memory and are lost on reload unless exported. CSV files may contain confidential information. Spreadsheet formula-like text receives protective escaping. The optional loopback server is not a public deployment target.

No user authentication, role permissions, encrypted persistence, immutable audit history, or independent security assessment is provided. Do not use this prototype as a production accounting system or as evidence of audit assurance.
