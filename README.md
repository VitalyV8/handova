# Handova

Room-by-room handover and snagging on your own plan. One offline HTML file: plans, photos and defects stay on the device.
In Claude the same file can share a project with site supervision, contractors and observers.

- Site: https://vitalyv8.github.io/handova/
- Build: `python3 build.py` joins `src/head.html` and the script parts in `src/` into `index.html`.
- Check: `node --check` on the joined script before publishing.

## Source files

| File | What it does |
|---|---|
| `src/head.html` | Page, styles, markup |
| `src/engine.js` | Plan reader: walls from PDF vectors, rooms from names |
| `src/photo.js` | Photos of printed plans: sheet straightening, even light, wall mask |
| `src/share.js` | Shared projects in Claude: sync, roles, uploaded files |
| `src/core.js` | Data, storage, plan view, rooms |
| `src/reading.js` | Opening PDF and image files, storing levels |
| `src/pdfx.js` | PDF reports and certificates |
| `src/pack.js` | Files for contractors and their replies |
| `src/ui1.js` `src/ui2.js` `src/ui3.js` | Screens and sheets |

## Tests

`tests/` holds the Playwright checks used during development: simulated plan photos (`synth9.py`, `photo9.py`, `eval9.py`) and several people on one shared project with a stand-in for Claude storage (`share9.py`, `mock_claude.js`), and the quick defect from a photo and spoken words (`quick9.js`, Node: `APPDIR=. PHOTO=any.jpg node tests/quick9.js`). Paths inside point to the development machine.
