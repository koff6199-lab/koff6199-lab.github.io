# Koff Lab — Project collection

A personal collection of browser-based projects and experiments.

| Project | Scope | Documentation |
| --- | --- | --- |
| Ledger Lab | Accounting review prototype with optional local Grok backend | [Project README](accounting/README.md) |
| Nairu Gomoku | Hosted browser game build | See below |
| dwell-on-something | Upstream AI companion fork | [Fork repository](https://github.com/koff6199-lab/dwell-on-something) |

## Project portfolio

- [Portfolio page source](portfolio/index.html) · [Intended online portfolio](https://koff6199-lab.github.io/portfolio/)
- [Ledger Lab source](accounting/index.html) · [Intended online tool](https://koff6199-lab.github.io/accounting/)

The online addresses require an active GitHub Pages deployment. The original game remains the root page; additional tools live in separate directories.

---

## Nairu Gomoku · 奶茹五子棋

A Chinese-language browser game for Gomoku (Five in a Row).

## Game modes

- **Computer opponent:** challenge Nairu.
- **Local multiplayer:** two players share a screen.
- **Online multiplayer:** play remotely using the game's online mode.

## Technical overview

- Single-page HTML, CSS and JavaScript build in `index.html`.
- Mobile-friendly viewport and light/dark themes.
- Theme preferences saved locally in the browser.
- Browser compatibility checks and an error recovery screen.

## Getting started

Open `index.html` in a recent version of Chrome, Edge or Safari. Alternatively, serve the directory with `python -m http.server 8000` and open `http://localhost:8000/`.

Online multiplayer requires network access and may depend on external services. Live multiplayer availability has not been independently verified.

## Project status

This repository hosts a web build of the game. Original authorship and individual component contributions should be documented separately where applicable.

## Planned improvements

- Test local and online gameplay across mobile and desktop browsers.
- Document networking dependencies and deployment steps.
- Record changes between builds and credit upstream contributions where applicable.

## Website deployment

This repository uses the naming convention for a GitHub Pages user site. If Pages is enabled, the intended site address is [koff6199-lab.github.io](https://koff6199-lab.github.io/).

The [Ru repository](https://github.com/koff6199-lab/Ru) contains a related build of the same game.
