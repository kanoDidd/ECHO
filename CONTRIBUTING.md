# Contributing to ECHO

Use Node.js 22 or newer and Python 3.10 or newer. Clone the repository and run these commands at its root. There is no package install step.

```sh
npm run check
npm test
python3 scripts/browser.py
python3 scripts/package.py
```

The browser test starts a server bound to loopback and runs Chrome or Chromium with a temporary profile. The popup test uses the real form with a simulated active tab and scripting API. Set `CHROME_BIN` to the browser executable if necessary. The test writes and deletes fictional data inside that profile. The archive in `dist/` contains the extension and license only.

For manual review, load the project root as an unpacked extension. The standalone dashboard is also available with `npm run preview` at http://127.0.0.1:8080. Its database is separate. Use a clean profile and fictional data.

## Manual extension checklist

1. Open a public article, select text, open ECHO and use **Use selection**. Verify the text and save with a trail name.
2. Open **Library**, verify the save, then search its note. Capture a second page in that trail and replay it.
3. Exclude a test domain. Verify the popup rejects that domain and its subdomains. Confirm that existing entries remain.
4. Test a restricted browser page, a URL with a query and a page containing a password field. Check that the library stays accessible.
5. Export, inspect and restore a small fictional archive. Confirm that importing it twice leaves a single copy.

## Code map

- `src/core.mjs` contains pure search, trail, sanitization and export functions.
- `src/db.mjs` owns IndexedDB transactions. Keep imports atomic.
- `src/capture.mjs` isolates page extraction. The injected function must be self-contained.
- `src/app.mjs` and `src/ui.mjs` render the library. Keep all captured content out of HTML injection sinks.
- `src/expand.mjs` handles optional built-in language model support.

Keep pull requests focused and describe the user-visible behavior. Include regression tests. Use the demo for screenshots. Explain any proposed permission change before implementing it.
