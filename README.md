<p align="center">
  <img src="assets/icon128.png" width="76" alt="ECHO logo">
</p>
<h1 align="center">ECHO</h1>
<p align="center"><strong>Find the page. Replay how you got there.</strong></p>
<p align="center">A local research library for Chromium browsers. No account, no backend, no build step.</p>
<p align="center">
  <a href="https://echo-research-memory.vercel.app/demo/">Live demo</a> ·
  <a href="https://echo-research-memory.vercel.app/#film">30-second tour</a> ·
  <a href="https://github.com/kanoDidd/ECHO/releases/download/v0.1.0/echo-0.1.0.zip">Download v0.1.0</a> ·
  <a href="#install">Install</a> ·
  <a href="#try-it-in-a-minute">Try the demo</a> ·
  <a href="#how-search-works">Search</a> ·
  <a href="SECURITY.md">Privacy</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

![The ECHO sample library showing a timeline of sources, a saved note and the Color in motion trail](docs/library.webp)

You remember a note about warm lighting. The article title is gone, and the other three pages you compared it with are scattered across different sites. Search for the note in ECHO, open its trail and step through the sources in the order you saved them.

ECHO keeps the links you choose, your reason for saving them and any passages you explicitly add. It runs inside your browser and works offline once installed. Opening an original page still needs access to that site.

## Install

1. [Download the extension ZIP](https://github.com/kanoDidd/ECHO/releases/download/v0.1.0/echo-0.1.0.zip) and extract it to a folder you plan to keep.
2. In Chrome, visit `chrome://extensions`. Enable **Developer mode** and choose **Load unpacked**.
3. Select the extracted folder containing `manifest.json`. Pin **ECHO** in the extensions menu.
4. Open a regular webpage and click ECHO. Save just the link, or choose **Use selection** or **Read article** and review the excerpt. Click **Save memory**.

**Updating** · Export a backup first. Replace the files in the same folder and click **Reload** on the extensions page. Uninstalling or changing profiles can remove access to local data.

## Try it in a minute

[Open the live demo](https://echo-research-memory.vercel.app/demo/) without installing anything. To explore it locally, click **Library** in the popup. In an empty library, choose **Explore a sample library**. The sample data stays in memory and disappears on exit.

- Press `/` and search for `colour`. See why ECHO matched a page that uses the spelling *color*.
- Open **Color in motion**, then **Replay**. The trail advances through saved notes and passages without loading any external pages.
- Open **Connections** and select a neighbor to see a new set of links. **Time capsule** brings back up to five older saves each day.

| Replay a trail | Explore connections |
| --- | --- |
| [![Five saved pages in chronological order, with replay controls](docs/trails.webp)](docs/trails.webp) | [![A focal memory connected to four other pages with explanations](docs/connections.webp)](docs/connections.webp) |

## How search works

| Try | What it does |
| --- | --- |
| `camera last week` | Search the last seven calendar days, including today |
| `site:developer.mozilla.org audio` | Limit results to a domain and its subdomains |
| `trail:"Color in motion" lighting` | Search inside a named trail |
| `is:starred yesterday` | Find favorites from the previous local calendar day |

ECHO ranks words in titles, notes, tags, trails, hostnames and excerpts. A small English vocabulary connects related concepts. ECHO also looks for words that repeatedly appear together in your own library. These associations are recalculated from the filtered results and shown beside matches. They can be noisy, especially with small collections.

**Optional AI** · On supported browsers, **Expand with AI** asks an already available on-device language model for related keywords. Only your query is passed to the model. You can edit the suggested words. ECHO does not download models or require an API key. Standard search uses no neural embeddings.

## Trails and sharing

Give a trail a name to group captures across days. Select **Use for new saves** to keep adding to it. Unnamed captures form chronological sessions separated by a gap of more than 45 minutes or by a named save.

| Export | Contains | Intended use |
| --- | --- | --- |
| **Export backup** | Full links, notes, passages, tags, stars, trail names and timestamps | Private restore or migration |
| **Export redacted** | Step order, relative minutes, star flags and whether a note or passage exists | Review a research pattern without including source text |

Backups are unencrypted. Import validates the whole file, applies current URL rules and skips IDs already present. Settings stay local. A redacted trail cannot restore a library.

## Privacy and limits

- IndexedDB stores up to 5,000 memories per profile, with up to 12,000 characters per excerpt. Search runs in memory. Large libraries can take longer to open.
- The extension requests `activeTab` and `scripting`. It has no background crawler, history permission, analytics, persistent site permissions or remote font requests.
- Fragments and, by default, query strings are removed. Some links need their queries to work. **Privacy & data** lets you change this and exclude domains.
- Browser-internal pages and some protected pages cannot provide excerpts. Built-in checks miss some sensitive content. Review what you save and read the [security notes](SECURITY.md).

## Develop

[![Check ECHO](https://github.com/kanoDidd/ECHO/actions/workflows/check.yml/badge.svg)](https://github.com/kanoDidd/ECHO/actions/workflows/check.yml) · [Release notes](https://github.com/kanoDidd/ECHO/releases/tag/v0.1.0)

Use Node.js 22+, Python 3.10+ and a local Chromium browser. There are no runtime packages to install.

```sh
npm run preview              # standalone dashboard on 127.0.0.1:8080
npm run check                # manifest, icons and syntax
npm test                     # unit tests
python3 scripts/browser.py   # isolated browser and storage checks
python3 scripts/package.py   # installable ZIP in dist/
```

The preview has its own database. Toolbar capture requires loading the extension. See the [contribution guide](CONTRIBUTING.md) for the code map and manual checks.

## Help test ECHO

Try finding the lighting guide in the [demo](https://echo-research-memory.vercel.app/demo/). Can you get back to the other sources without knowing their titles? [Share what worked or where you got stuck](https://github.com/kanoDidd/ECHO/issues/new?template=feedback.md). Please use only sample data in public issues.

## Roadmap

- Edit, rename and split saved trails.
- Add a reviewed reading-list export with individually selectable links.
- Benchmark larger libraries and move expensive searches off the UI thread.

[MIT](LICENSE) · Built by [kanoDidd](https://github.com/kanoDidd)
