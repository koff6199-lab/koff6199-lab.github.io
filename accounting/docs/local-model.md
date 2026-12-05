# Optional model integration

This experimental extension is not required for any financial calculation or report. No live service verification has been completed.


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

