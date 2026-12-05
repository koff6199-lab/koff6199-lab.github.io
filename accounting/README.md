# Ledger Lab

A small browser-based journal review tool for accounting students. Built with AI assistance.

[Try the browser version](https://koff6199-lab.github.io/accounting/) · [Project portfolio](https://koff6199-lab.github.io/portfolio/)

## What it checks

- Batch debit and credit totals using integer cents.
- Individual journal entry balances when an entry ID is supplied.
- Possible duplicate lines, two-sided lines and zero amounts.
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

## Offline API tests

Run `python3 -m unittest discover -s accounting -p 'test_server.py'` from the repository root. These tests mock the API and require no key or paid request. They do not establish live API availability.

## Limitations

17 logic checks passed during development, including offsetting entry imbalances, duplicate scoping, decimal precision and invalid input. Full browser and live API integration testing remain outstanding.

Balance checks and exception flags are review indicators, not professional audit findings. Use synthetic or non-sensitive data for external AI review.
