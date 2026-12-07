# Vyaparasetu Architecture Explorer

Open `../../VYAPARASETU_MASTER_ARCHITECTURE.html` directly in a modern browser for the portable offline explorer. No server, CDN, or network connection is required. The modular version is `index.html`; it loads its companion styles, application script, and JSON data files from this directory.

## Explorer controls

- Use the top navigation to switch between platform, role, workflow, rule, state, tracker, and coverage views.
- Search by name, description, source path, endpoint, role, or rule text. `/` focuses search and Escape clears it.
- Use the left tree to inspect an architecture item. Selecting it opens source and dependency details at right.
- The implementation tracker stores development notes/status locally in browser `localStorage`. Export JSON for backup or CSV for a checklist; import a JSON backup to restore it.
- Evidence status and editable development status are separate.

## Evidence and limits

This is a static source audit. It does not claim whole-repository semantic coverage or runtime verification. Read `MASTER_ARCHITECTURE_REPORT.md` and `audits/` for source-level detail and reviewed-file ledgers. Unknown or conflicting behaviors are explicitly marked as unresolved. The build script regenerates the JSON data and portable HTML from the curated source mapping in `build_architecture.py`.
