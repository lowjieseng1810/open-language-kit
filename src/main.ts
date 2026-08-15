import "./styles/product-theme.css";
import "./styles/language.css";
import "./styles/level.css";
import "./styles/kit.css";
import "./styles/editor.css";
import "./vendor/level.js";
import { mountEditor, renderPreview } from "./editor-app";
import { ACHIEVEMENT_DEFS } from "./lib/achievements";
import { loadCatalog, loadCourse, loadDictionary } from "./lib/catalog";
import { applyTheme, loadDraft } from "./lib/editor";
import { hydrateMedia } from "./lib/editor-storage";
import {
  completedCount,
  completeLevel,
  loadProgress,
  recordDictionaryLookup,
  recordQuizPass,
  saveStep,
} from "./lib/progress";
import type { DictionaryWord, LanguageManifest } from "./lib/schema";

const app = document.getElementById("app");
if (!app) {
  throw new Error("#app is missing");
}

applyTheme(loadDraft().theme);

function parseRoute(): string[] {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return hash.split("/").filter(Boolean);
}

function go(path: string): void {
  window.location.hash = path;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function nav(): string {
  const here = window.location.hash || "#/";
  const link = (href: string, label: string) =>
    `<a href="${href}"${here.startsWith(href) ? ' aria-current="page"' : ""}>${label}</a>`;
  return `
    <header class="kit-nav">
      <a class="kit-brand" href="#/">Open Language Kit</a>
      <nav>
        ${link("#/languages", "Languages")}
        ${link("#/dictionary", "Dictionary")}
        ${link("#/quiz", "Quiz")}
        ${link("#/compare", "Compare")}
        ${link("#/progress", "Progress")}
        ${link("#/editor", "Editor")}
      </nav>
    </header>
  `;
}

async function render(): Promise<void> {
  applyTheme(loadDraft().theme);
  const parts = parseRoute();
  if (parts[0] === "editor") {
    if (parts[1] === "preview") {
      renderPreview(app!, nav(), await hydrateMedia(loadDraft()));
      return;
    }
    await mountEditor(app!, nav());
    return;
  }
  if (parts[0] === "language" && parts[1]) {
    await renderLanguage(parts[1]);
    return;
  }
  if (parts[0] === "learn" && parts[1]) {
    await renderLearn(parts[1]);
    return;
  }
  if (parts[0] === "level" && parts[1] && parts[2]) {
    await renderLevel(parts[1], Number(parts[2]));
    return;
  }
  if (parts[0] === "languages") {
    await renderLanguages();
    return;
  }
  if (parts[0] === "dictionary") {
    await renderDictionary(parts[1]);
    return;
  }
  if (parts[0] === "quiz") {
    await renderQuiz(parts[1]);
    return;
  }
  if (parts[0] === "compare") {
    await renderCompare();
    return;
  }
  if (parts[0] === "progress") {
    renderProgress();
    return;
  }
  renderHome();
}

function renderHome(): void {
  app!.innerHTML = `
    ${nav()}
    <main class="kit-home">
      <div class="kit-home-grid">
        <div>
          <p class="page-kicker">Reusable learning template</p>
          <h1>Build a language-learning website from data files</h1>
          <p>Open Language Kit is a frontend framework. Add a JSON language pack to ship lessons, a dictionary, quizzes, comparison, and local progress  -  without Flask or a database.</p>
          <p class="demo-banner">Lumen and Northwind are invented DEMO packs, not real languages.</p>
          <div class="kit-actions">
            <a class="kit-btn" href="#/languages">Explore languages</a>
            <a class="kit-btn ghost" href="#/editor">Open pack editor</a>
          </div>
        </div>
        <aside class="kit-home-aside">
          <p class="page-kicker">For authors</p>
          <h2>Create your own site</h2>
          <p>Use the course builder to add lessons, vocabulary, quizzes, images, and audio in the browser. Export JSON. This page cannot write your git repo.</p>
        </aside>
      </div>
    </main>
  `;
}

async function renderLanguages(): Promise<void> {
  const languages = await loadCatalog();
  app!.innerHTML = `
    ${nav()}
    <main class="page-shell">
      <p class="page-kicker">Discovery</p>
      <h1>Language packs</h1>
      <p>Each folder under <code>public/languages/</code> is one pack. Replace the demos with your own.</p>
      <div class="discover-grid">
        ${languages
          .map(
            (lang) => `
          <a class="discover-card" href="#/language/${encodeURIComponent(lang.id)}">
            <span class="page-kicker">${escapeHtml(lang.eyebrow || "Language")}</span>
            <h2>${escapeHtml(lang.displayName)}</h2>
            <p>${escapeHtml(lang.blurb || "")}</p>
            <div class="discover-meta">
              <span class="chip">${escapeHtml(lang.region || "Region TBD")}</span>
              <span class="chip">${lang.levels.length} levels</span>
              ${lang.demo ? '<span class="chip">Demo</span>' : ""}
            </div>
          </a>`
          )
          .join("")}
      </div>
    </main>
  `;
}

async function renderLanguage(id: string): Promise<void> {
  const languages = await loadCatalog();
  const lang = languages.find((item) => item.id === id);
  if (!lang) {
    app!.innerHTML = `${nav()}<main class="page-shell"><p class="empty">Unknown language pack.</p></main>`;
    return;
  }
  const progress = loadProgress();
  const done = completedCount(progress, id);
  app!.innerHTML = `
    ${nav()}
    <main class="language-page page-shell">
      <a class="back-link" href="#/languages">&larr; All languages</a>
      <section class="language-hero">
        <div class="language-hero-content">
          <span class="language-eyebrow">${escapeHtml(lang.eyebrow || "")}</span>
          <h1>${escapeHtml(lang.displayName)}</h1>
          <p class="language-hero-description">${escapeHtml(lang.blurb || "")}</p>
          ${lang.demoNote ? `<p class="demo-banner">${escapeHtml(lang.demoNote)}</p>` : ""}
          <div class="language-hero-actions">
            <a class="primary-language-button" href="#/learn/${encodeURIComponent(id)}">
              ${done > 0 ? "Continue learning" : "Start learning"} &rarr;
            </a>
            <a class="secondary-language-button" href="#/dictionary/${encodeURIComponent(id)}">Dictionary</a>
          </div>
        </div>
      </section>
      <section class="language-facts">
        <article class="fact-card"><span class="fact-label">Region</span><strong>${escapeHtml(lang.region || " - ")}</strong></article>
        <article class="fact-card"><span class="fact-label">Family</span><strong>${escapeHtml(lang.family || " - ")}</strong></article>
        <article class="fact-card"><span class="fact-label">Levels complete</span><strong>${done} / ${lang.levels.length}</strong></article>
      </section>
      <p>${escapeHtml(lang.about || "")}</p>
    </main>
  `;
}

async function renderLearn(id: string): Promise<void> {
  const languages = await loadCatalog();
  const lang = languages.find((item) => item.id === id);
  if (!lang) {
    app!.innerHTML = `${nav()}<main class="page-shell"><p class="empty">Unknown language pack.</p></main>`;
    return;
  }
  const progress = loadProgress();
  app!.innerHTML = `
    ${nav()}
    <main class="page-shell">
      <a class="back-link" href="#/language/${encodeURIComponent(id)}">&larr; ${escapeHtml(lang.displayName)}</a>
      <p class="page-kicker">Learning path</p>
      <h1>Learn ${escapeHtml(lang.displayName)}</h1>
      <p>Complete each level. Progress is stored in this browser only.</p>
      <ol class="kit-levels">
        ${lang.levels
          .map((level) => {
            const row = progress.levels[`${id}:${level.number}`];
            const label = row?.completed ? "Completed" : row?.currentStep ? "In progress" : "Not started";
            return `<li><a href="#/level/${encodeURIComponent(id)}/${level.number}">Level ${level.number}  -  ${escapeHtml(level.title)} <small>${label}</small></a></li>`;
          })
          .join("")}
      </ol>
    </main>
  `;
}

async function renderLevel(id: string, levelNum: number): Promise<void> {
  const languages = await loadCatalog();
  const lang = languages.find((item) => item.id === id);
  const course = await loadCourse(id);
  const level = course[String(levelNum)];
  if (!lang || !level) {
    app!.innerHTML = `${nav()}<main class="page-shell"><p class="empty">Unknown level.</p></main>`;
    return;
  }
  const progress = loadProgress();
  const saved = progress.levels[`${id}:${levelNum}`];
  app!.innerHTML = `
    ${nav()}
    <main class="level-page lesson-immersive" id="lesson-config">
      <div class="level-topbar">
        <a class="level-back-link" href="#/learn/${encodeURIComponent(id)}">&larr; Back to ${escapeHtml(lang.displayName)}</a>
        <div class="level-progress-wrap" aria-label="Level progress">
          <div class="level-progress-track"><div class="level-progress-fill" id="level-progress-fill"></div></div>
          <span class="level-progress-text" id="level-progress-text">0%</span>
        </div>
      </div>
      <section class="level-header">
        <span class="level-eyebrow">${escapeHtml(lang.displayName)} course</span>
        <h1>Level ${levelNum}  -  ${escapeHtml(level.title || "")}</h1>
        <p>Learn step by step. Progress stays on this device.</p>
      </section>
      <section class="learning-card" aria-live="polite">
        <span class="step-label" id="step-label">Learn</span>
        <div class="learning-content">
          <h2 class="learning-title" id="learning-title">Loading lesson...</h2>
          <p class="learning-instruction" id="learning-instruction">Your lesson is being prepared.</p>
          <div id="learning-body"></div>
          <div class="hint-area" id="hint-area">
            <button type="button" class="hint-button" id="hint-button">Show Hint</button>
            <div class="hint-box" id="hint-box" aria-live="polite"></div>
          </div>
          <div class="feedback-box" id="feedback-box"></div>
          <div class="learning-actions">
            <span class="action-hint" id="action-hint">Continue when you are ready.</span>
            <div class="learning-action-buttons">
              <button type="button" class="secondary-action-button" id="replay-action-button" hidden>Replay Journey</button>
              <button type="button" class="primary-action-button" id="primary-action-button">Continue</button>
            </div>
          </div>
        </div>
      </section>
    </main>
  `;

  window.OLK_saveStep = async (nextStep: number) => {
    saveStep(id, levelNum, nextStep);
  };
  window.OLK_saveComplete = async () => {
    completeLevel(id, levelNum, level.steps.length);
  };
  window.LEVEL_LESSON = {
    returnUrl: `#/language/${id}`,
    savedStep: saved?.currentStep || 0,
    levelCompleted: !!saved?.completed,
    replayMode: false,
    steps: level.steps,
  };
  window.startOpenLanguageLesson?.();
}

async function renderDictionary(selectedId?: string): Promise<void> {
  const languages = await loadCatalog();
  const id = selectedId || languages[0]?.id;
  const words = id ? await loadDictionary(id) : [];
  app!.innerHTML = `
    ${nav()}
    <main class="page-shell">
      <p class="page-kicker">Lookup</p>
      <h1>Dictionary</h1>
      <div class="dict-layout">
        <section class="dict-search">
          <label>Language
            <select id="dict-lang">${languages.map((lang) => `<option value="${lang.id}" ${lang.id === id ? "selected" : ""}>${escapeHtml(lang.displayName)}</option>`).join("")}</select>
          </label>
          <input id="dict-q" type="search" placeholder="Search headwords or meanings" aria-label="Search dictionary" />
          <ul class="kit-dict" id="dict-list"></ul>
          <p class="empty" id="dict-empty" hidden>No matching entries.</p>
        </section>
        <article class="dict-entry" id="dict-entry">
          <p class="empty">Select a word to read its gloss, example, and notes.</p>
        </article>
      </div>
    </main>
  `;
  const list = document.getElementById("dict-list")!;
  const empty = document.getElementById("dict-empty")!;
  const entry = document.getElementById("dict-entry")!;
  const query = document.getElementById("dict-q") as HTMLInputElement;
  const select = document.getElementById("dict-lang") as HTMLSelectElement;
  const paint = (rows: DictionaryWord[]) => {
    empty.hidden = rows.length > 0;
    list.innerHTML = rows
      .map(
        (word) =>
          `<li><button type="button" data-id="${escapeHtml(word.id)}"><strong>${escapeHtml(word.headword)}</strong><br><span>${escapeHtml(word.gloss)}</span></button></li>`
      )
      .join("");
  };
  const show = (word: DictionaryWord) => {
    recordDictionaryLookup();
    entry.innerHTML = `<p class="page-kicker">${escapeHtml(word.category || "Entry")}</p><h2>${escapeHtml(word.headword)}</h2><p>${escapeHtml(word.gloss)}</p>${word.example ? `<p><em>${escapeHtml(word.example)}</em></p>` : ""}${word.notes ? `<p>${escapeHtml(word.notes)}</p>` : ""}`;
  };
  paint(words);
  query.addEventListener("input", () => {
    const q = query.value.toLowerCase();
    paint(words.filter((word) => `${word.headword} ${word.gloss}`.toLowerCase().includes(q)));
  });
  select.addEventListener("change", () => go(`/dictionary/${select.value}`));
  list.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (!button) {
      return;
    }
    list.querySelectorAll("button").forEach((el) => el.classList.remove("is-active"));
    button.classList.add("is-active");
    const word = words.find((item) => item.id === button.getAttribute("data-id"));
    if (word) {
      show(word);
    }
  });
}

async function renderQuiz(selectedId?: string): Promise<void> {
  const languages = await loadCatalog();
  const id = selectedId || languages[0]?.id;
  const words = id ? await loadDictionary(id) : [];
  const pool = words.filter((word) => word.headword && word.gloss).slice(0, 5);
  let index = 0;
  let score = 0;
  const paintQuestion = () => {
    const item = pool[index];
    if (!item) {
      app!.querySelector(".quiz-stage")!.innerHTML = `<h2>Session complete</h2><p>You answered ${score} of ${pool.length} correctly. Progress is local only.</p><button class="kit-btn" id="quiz-again">Try again</button>`;
      document.getElementById("quiz-again")?.addEventListener("click", () => go(`/quiz/${id}`));
      return;
    }
    const distractors = pool.filter((word) => word.id !== item.id).slice(0, 2);
    const options = shuffle([item.gloss, ...distractors.map((word) => word.gloss)]);
    const pct = Math.round((index / Math.max(pool.length, 1)) * 100);
    document.getElementById("quiz-body")!.innerHTML = `
      <p class="page-kicker">Question ${index + 1} of ${pool.length}</p>
      <div class="quiz-progress" aria-label="Quiz progress"><span style="width:${pct}%"></span></div>
      <h2>What does "${escapeHtml(item.headword)}" mean?</h2>
      <div class="kit-options">${options.map((opt) => `<button type="button" class="quiz-option" data-value="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`).join("")}</div>
      <p id="quiz-feedback" class="feedback-box"></p>
    `;
    document.querySelectorAll(".quiz-option").forEach((button) => {
      button.addEventListener("click", () => {
        const choice = (button as HTMLButtonElement).dataset.value;
        const feedback = document.getElementById("quiz-feedback")!;
        document.querySelectorAll(".quiz-option").forEach((el) => ((el as HTMLButtonElement).disabled = true));
        if (choice === item.gloss) {
          button.classList.add("is-right");
          feedback.textContent = "Correct.";
          score += 1;
          recordQuizPass();
        } else {
          button.classList.add("is-wrong");
          feedback.textContent = `The intended meaning is ${item.gloss}.`;
        }
        window.setTimeout(() => {
          index += 1;
          paintQuestion();
        }, 700);
      });
    });
  };
  app!.innerHTML = `
    ${nav()}
    <main class="page-shell">
      <p class="page-kicker">Practice</p>
      <h1>Quiz</h1>
      <label>Language
        <select id="quiz-lang">${languages.map((lang) => `<option value="${lang.id}" ${lang.id === id ? "selected" : ""}>${escapeHtml(lang.displayName)}</option>`).join("")}</select>
      </label>
      <section class="quiz-stage">${pool.length ? '<div id="quiz-body"></div>' : '<p class="empty">No dictionary words in this pack.</p>'}</section>
    </main>
  `;
  document.getElementById("quiz-lang")?.addEventListener("change", (event) => {
    go(`/quiz/${(event.target as HTMLSelectElement).value}`);
  });
  if (pool.length) {
    paintQuestion();
  }
}

async function renderCompare(): Promise<void> {
  const languages = await loadCatalog();
  const first = languages[0];
  const second = languages[1] || languages[0];
  if (!first || !second) {
    app!.innerHTML = `${nav()}<main class="page-shell"><p class="empty">Add at least one language pack.</p></main>`;
    return;
  }
  const paint = (a: LanguageManifest, b: LanguageManifest) => `
    ${nav()}
    <main class="page-shell">
      <p class="page-kicker">Side by side</p>
      <h1>Compare packs</h1>
      <div class="compare-controls">
        <label>Language A <select id="compare-a">${languages.map((lang) => `<option value="${lang.id}" ${lang.id === a.id ? "selected" : ""}>${escapeHtml(lang.displayName)}</option>`).join("")}</select></label>
        <label>Language B <select id="compare-b">${languages.map((lang) => `<option value="${lang.id}" ${lang.id === b.id ? "selected" : ""}>${escapeHtml(lang.displayName)}</option>`).join("")}</select></label>
      </div>
      <div class="compare-board">
        <article class="compare-col a"><h2>${escapeHtml(a.displayName)}</h2><p>${escapeHtml(a.region || " - ")}</p><p>${escapeHtml(a.family || " - ")}</p><p>${escapeHtml(a.writingSystem || " - ")}</p><p>${a.levels.length} levels</p></article>
        <article class="compare-col b"><h2>${escapeHtml(b.displayName)}</h2><p>${escapeHtml(b.region || " - ")}</p><p>${escapeHtml(b.family || " - ")}</p><p>${escapeHtml(b.writingSystem || " - ")}</p><p>${b.levels.length} levels</p></article>
      </div>
    </main>
  `;
  app!.innerHTML = paint(first, second);
  const bind = () => {
    const refresh = () => {
      const a = languages.find((lang) => lang.id === (document.getElementById("compare-a") as HTMLSelectElement).value)!;
      const b = languages.find((lang) => lang.id === (document.getElementById("compare-b") as HTMLSelectElement).value)!;
      app!.innerHTML = paint(a, b);
      bind();
    };
    document.getElementById("compare-a")?.addEventListener("change", refresh);
    document.getElementById("compare-b")?.addEventListener("change", refresh);
  };
  bind();
}

function renderProgress(): void {
  const store = loadProgress();
  const lookups = Math.min(100, store.dictionaryLookups * 10);
  const quizzes = Math.min(100, store.quizzesPassed * 20);
  const levels = Math.min(100, Object.keys(store.levels).length * 25);
  app!.innerHTML = `
    ${nav()}
    <main class="page-shell">
      <p class="page-kicker">Dashboard</p>
      <h1>Progress</h1>
      <p>Stored in this browser only. There is no account backend.</p>
      <section class="progress-dash">
        <article class="stat-card"><span>Dictionary</span><strong>${store.dictionaryLookups}</strong><div class="meter"><span style="width:${lookups}%"></span></div></article>
        <article class="stat-card"><span>Quizzes</span><strong>${store.quizzesPassed}</strong><div class="meter"><span style="width:${quizzes}%"></span></div></article>
        <article class="stat-card"><span>Levels tracked</span><strong>${Object.keys(store.levels).length}</strong><div class="meter"><span style="width:${levels}%"></span></div></article>
      </section>
      <ul class="achieve-grid">
        ${ACHIEVEMENT_DEFS.map((def) => {
          const on = store.achievements.includes(def.key);
          return `<li class="${on ? "on" : ""}"><strong>${escapeHtml(def.title)}</strong>  -  ${escapeHtml(def.description)} ${on ? "(unlocked)" : "(locked)"}</li>`;
        }).join("")}
      </ul>
    </main>
  `;
}
function shuffle<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}

window.addEventListener("hashchange", () => {
  void render();
});
void render();
