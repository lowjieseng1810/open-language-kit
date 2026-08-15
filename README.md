# Open Language Kit

A reusable frontend template for building language-learning websites from JSON language packs.

It exists so you can ship lessons, a dictionary, quizzes, comparison, and local progress without rebuilding the learning engine. It is for teachers, linguists, and developers who want a starting kit — not a hosted school platform and not a Malaysia-only product.

## Live Demo

https://lowjieseng1810.github.io/open-language-kit/

## Screenshots

### Overview

![Open Language Kit home](./olk-overview.png)

### Learning experience

![Language packs](./olk-languages.png)

![Practice quiz](./olk-quiz.png)

### Course builder

![Pack editor](./olk-editor.png)

### Language content tools

![Dictionary](./olk-dictionary.png)

![Compare packs](./olk-compare.png)

## Features

- Language selection from `public/languages/`
- Learning path and step-based lessons
- Vocabulary, discover, respond, and in-lesson quiz steps
- Dictionary search
- Practice quizzes generated from dictionary JSON
- Language comparison
- Browser-local progress and simple achievements
- In-browser Language Pack / Course Builder (dynamic lessons, vocabulary, quizzes, images, audio, theme, import/export)

## How to create your own language-learning website

1. Open **Editor** (`/#/editor`).
2. Add levels, lessons, content blocks, vocabulary, quiz questions, images, and audio. There is no application-level count cap; normal browser/device storage limits still apply.
3. Media files are stored in IndexedDB in this browser, not in localStorage and not in git.
4. Use theme color pickers for a live palette preview.
5. **Preview** renders the current draft. **Export** downloads `manifest.json`, `course.json`, `dictionary.json`, `theme.json`, `editor-draft.json`, `asset-paths.json`, plus original media files when available.
6. Copy those files into `public/languages/<id>/` and list the pack in `public/languages/index.json`.
7. **Import JSON** can restore an `editor-draft.json` (or a wrapped `{ draft: ... }` object).

The editor does **not** publish to GitHub and cannot write your repository.

## Architecture

Vite + TypeScript SPA. No Flask, SQLite, or login. Course playback uses the extracted Malaysia Linguistics Lab lesson engine (`src/vendor/level.js`) with a localStorage adapter.

## Language data model

Each pack is a folder:

```
public/languages/<id>/
  manifest.json    # metadata, level list
  course.json      # levels → steps
  dictionary.json  # searchable words
```

Register packs in `public/languages/index.json`.

Step types (from the original engine): `scene`, `discover`, `respond`, `vocabulary`, `quiz`, `conversation`.

Optional fields: `pronunciation`, `category`, `example`, `notes`, `hint`, `correctIndex`, `difficulty` (store it on a word or quiz item if you need it).

## How to add a new language

1. Copy `public/languages/lumen/` to `public/languages/your-id/`.
2. Edit `manifest.json`, `course.json`, and `dictionary.json`.
3. Add the pack to `public/languages/index.json`.
4. Reload the app.

Do not invent facts for real languages. Use community-reviewed sources.

## How to add lessons

Add a numbered key in `course.json` with a `title` and `steps` array matching the original step schema.

## How to add vocabulary

Add `type: "vocabulary"` steps (`word`, `meaning`, `note`) and matching dictionary entries.

## How to add quizzes

Use in-lesson `type: "quiz"` steps, or rely on `/#/quiz` which builds meaning questions from dictionary glosses.

## How progress works

`localStorage` key `open-language-kit-progress` stores current step, completed levels, dictionary lookups, quiz passes, and achievement keys. There is no server account.

## Installation

```bash
git clone https://github.com/lowjieseng1810/open-language-kit.git
cd open-language-kit
npm install
```

## Quick Start

```bash
npm run dev
```

Open the URL Vite prints (default `http://127.0.0.1:5174`).

## Development

```bash
npm run typecheck
npm test
```

## Build

```bash
npm run build
npm run preview
```

## Project structure

```
public/languages/     # replaceable language packs
src/vendor/level.js   # extracted lesson engine
src/styles/           # extracted + new CSS
src/lib/              # catalog, progress, schema, course builder
src/editor-app.ts     # visual editor
src/main.ts           # new SPA shell
```

## Customization

Change copy in `src/main.ts`, colors in `src/styles/kit.css`, and packs under `public/languages/`.

## Example language

**Lumen** and **Northwind** are constructed DEMO packs. They are not real languages.

## Contributing

Keep packs data-driven. Do not add a required backend.

## License

MIT. See [LICENSE](LICENSE) and [ATTRIBUTIONS.md](ATTRIBUTIONS.md).

## Origin & Attribution

Open Language Kit was extracted and refactored from reusable language-learning functionality originally developed for **Malaysia Linguistics Lab**.

- Original GitHub: https://github.com/lowjieseng1810/malaysia-linguistics-lab
- Original website: https://malaysialinguisticlab.com/

Some code originated in that project (lesson engine, level/language CSS, product theme, compare interaction pattern). Some was refactored (Flask progress → localStorage, generic routing, demo identity). Some was newly written (SPA shell, JSON catalog, dictionary/quiz/progress pages, constructed demo packs).

This repository is a **reusable language-learning website framework/template**, not a copy of the full Malaysia Linguistics Lab application.
