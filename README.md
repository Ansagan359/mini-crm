# MiniCRM

A lightweight **client tracker** for freelancers and small teams. Move clients
through a simple pipeline by drag & drop, keep deal values and notes, and see
your numbers at a glance. Runs entirely in the browser — no account, no server.

**[▶ Live demo](https://ansagan359.github.io/mini-crm/)**

![Vanilla JS](https://img.shields.io/badge/Vanilla_JS-141417?style=flat-square&logo=javascript&logoColor=6e56f7)
![No dependencies](https://img.shields.io/badge/dependencies-0-141417?style=flat-square)
![License MIT](https://img.shields.io/badge/license-MIT-141417?style=flat-square)

## Features

- **Pipeline** — Lead → In touch → Won / Lost, with drag & drop between stages
- **Deal values** — each stage totals its value; a stats bar sums the whole pipeline
- **Client cards** — name, company, contact, note and an auto-generated avatar
- **Live search** — filter clients by name, company or contact as you type
- **Export** — download the whole CRM as a JSON file for backup
- **Offline-first** — everything is stored in `localStorage`
- **Responsive** — stages scroll horizontally on phones
- **Zero dependencies** — plain HTML, CSS and JavaScript

## Run it locally

```bash
# open directly
open index.html

# or serve the folder
python -m http.server 8000   # then visit http://localhost:8000
```

## How it works

A single `state` object (`{ clients: [...] }`) drives the UI. Every edit mutates
that object, persists it to `localStorage`, and re-renders both the stats bar and
the pipeline. Drag & drop is built on the native HTML5 drag events — dropping a
card reads the new DOM order and writes each client's `stage` and `order` back
into state.

```
mini-crm/
├── index.html   # markup + client editor dialog
├── styles.css   # dark, premium theme
└── app.js       # state, stats, pipeline, drag & drop, export
```

## License

MIT — see [LICENSE](LICENSE).
