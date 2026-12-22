# Security and privacy

Please report vulnerabilities privately through the repository’s **Security** tab if private reporting is enabled. If unavailable, open a public issue asking for a private contact channel with no vulnerability details. Never post your real archive, account URLs, browsing excerpts or credentials. Include the affected version, browser and a minimal reproduction on a fictional page when a private channel is available.

The latest release receives fixes. ECHO stores plain text in the browser profile. Someone who can read that profile, access the unlocked dashboard or open an exported backup may read the archive. There is no app password, encryption layer or cloud recovery.

## Capture boundaries

- ECHO requests activeTab and scripting. It reads the active tab’s link and title when the toolbar popup opens. An explicit button press requests selected or article text in the top frame. There are no persistent host grants or background history scans.
- Exclusions cover a domain and its subdomains. They affect new saves and imports. Review existing saves separately. Password and card-field checks, sensitive route checks and query cleaning are heuristics. They can miss private content.
- The popup lets you review excerpts before saving. Do not capture private messages, tokens or confidential material. URLs can contain secrets in their path. Query retention is off by default.
- The dashboard renders captured text as text. Opening a source is a normal external navigation and can expose your visit to that site. Review imported links before following them.
- The optional built-in model receives only the search query after an explicit click. The extension requests no downloads or external AI endpoints. The extension policy blocks network connections from its pages.
- Redacted exports retain sequence, relative times, stars and the presence of notes and excerpts. Those patterns could be identifying. Review before sharing.
