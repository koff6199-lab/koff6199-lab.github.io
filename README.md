# Koff Lab

Small web projects and experiments in accounting and AI-assisted development.

[Portfolio](https://koff6199-lab.github.io/portfolio/) · [GitHub profile](https://github.com/koff6199-lab)

## Projects

| Project | Description |
| --- | --- |
| [Ledger Lab](accounting/) | Financial reconciliation, trial balances and exception workpapers. [Open tool](https://koff6199-lab.github.io/accounting/) |
| [Nairu Gomoku](https://github.com/koff6199-lab/Ru) | Hosted build of a browser-based Five in a Row game. [Play](https://koff6199-lab.github.io/) |
| [dwell-on-something](https://github.com/koff6199-lab/dwell-on-something) | Fork of an AI companion project. [Upstream](https://github.com/xinwithyu/dwell-on-something) |

## Ledger Lab

The accounting tool runs in the browser without an account or API key. It checks journal entries, summarizes account movements, calculates closing balances and produces review workpapers.

- [Getting started and input examples](accounting/README.md)
- [Automated tests](https://github.com/koff6199-lab/koff6199-lab.github.io/actions/workflows/ledger-tests.yml)
- [Journal engine tests](accounting/test_ledger.cjs) and [mock API tests](accounting/test_server.py)

## Repository layout

```text
index.html        Hosted game (original site entry)
portfolio/        Personal project website
accounting/       Ledger Lab, documentation and tests
profile/          Draft profile README
```

The original game remains at the root. Its two hosted builds are not separate original projects. Online multiplayer and individual authorship have not been independently established. Ledger Lab was developed with AI assistance; the companion project is credited to its upstream author.

## Local use

Open `accounting/index.html` in a modern browser, or serve this repository using `python3 -m http.server 8000`. The static version needs no API credentials. See the [accounting documentation](accounting/README.md) for input formats and review procedures.

For GitHub Pages status, see [deployments and workflow runs](https://github.com/koff6199-lab/koff6199-lab.github.io/actions).
