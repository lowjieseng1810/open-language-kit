# Extraction map

| Source | Destination | Role |
| --- | --- | --- |
| `static/js/level.js` | `src/vendor/level.js` | Extracted + local progress adapter |
| `static/css/level.css` | `src/styles/level.css` | Extracted |
| `static/css/language.css` | `src/styles/language.css` | Extracted |
| `static/css/product-theme.css` | `src/styles/product-theme.css` | Extracted |
| COURSE_DATA step schema | `public/languages/*/course.json` | Generalized (demo packs invented) |
| compare page pattern | `src/main.ts` compare view | Refactored |
| dictionary/quiz/progress UI | `src/main.ts` | Newly written, inspired by original pages |
| achievements.py | `src/lib/achievements.ts` | Newly written simplified local unlocks |

Not extracted: Flask, SQLite, auth, AI tutor, Earth explorer, real Malaysia course text.
