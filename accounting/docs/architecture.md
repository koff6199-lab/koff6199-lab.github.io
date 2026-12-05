# Architecture

Ledger Lab is a local-first, single-user financial review prototype. The static application has no runtime package dependencies.

| File | Responsibility |
| --- | --- |
| `index.html` | Semantic workspace markup |
| `styles.css` | Responsive presentation, light and dark color schemes |
| `engine.js` | Deterministic journal validation, account movements, trial balance, CSV and review workpapers |
| `statements.js` | Explicit account mapping, income statement, balance sheet and ratio calculations |
| `workflow.js` | Import normalization, classification suggestions and project validation |
| `analytics.js` | Comparative report calculations and exception filtering |
| `audit.js` | Journal population validation, configurable risk screening, selection and workpaper export |
| `audit-ui.js` | Separate audit workspace with local imports, pagination and review notes |
| `workspace.js` | Hash-based view navigation and live overview derived from session results |
| `app.js` | DOM events, report rendering, import/export and transient state |
| `server.py` | Optional loopback HTTP server; allowlisted assets and experimental external review adapter |
| `test_ledger.cjs` | Node unit and regression tests against the exported calculation functions |
| `test_server.py` | Offline Python adapter tests |
| `browser/workspace.spec.cjs` | Playwright user-workflow tests |

The calculation and statement modules expose frozen API objects for browser use and CommonJS exports for Node tests. The calculation, statement, workflow, analytics and audit modules do not read the DOM or send network requests. Integer-cent calculations preserve exact two-decimal amounts within the documented input limits. Financial classification requires complete explicit mappings; the statement generator rejects unbalanced journals and nominal opening balances.

## Verification

Run the commands in the main README. The CI workflow separates calculation / adapter checks from browser checks. Browser projects use Chromium, Firefox and mobile-emulated WebKit; these are representative automated regression checks, not exhaustive coverage or real-device certification.

## Security and data boundaries

Financial source data and review notes remain in browser memory unless explicitly exported as a project or report. Project files are unencrypted. Comparative projects remain transient. CSV files may contain confidential information. Spreadsheet formula-like text receives protective escaping. The optional loopback server is not a public deployment target.

No user authentication, role permissions, encrypted persistence, immutable audit history, or independent security assessment is provided. Do not use this prototype as a production accounting system or as evidence of audit assurance.
