import "./styles/product-theme.css";
import "./styles/language.css";
import "./styles/level.css";
import "./styles/kit.css";
import "./vendor/level.js";
import { ACHIEVEMENT_DEFS } from "./lib/achievements";
import { loadCatalog, loadCourse, loadDictionary } from "./lib/catalog";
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
  return `
    <header class="kit-nav">
      <a class="kit-brand" href="#/">Open Language Kit</a>
      <nav>
        <a href="#/languages">Languages</a>
        <a href="#/dictionary">Dictionary</a>
        <a href="#/quiz">Quiz</a>
        <a href="#/compare">Compare</a>
        <a href="#/progress">Progress</a>
      </nav>
    </header>
  `;
}

async function render(): Promise<void> {
  const parts = parseRoute();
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
      <p class="language-eyebrow">Reusable learning template</p>
      <h1>Build a language-learning website from data files</h1>
      <p>Open Language Kit is a frontend template. Add a JSON language pack to ship lessons, a dictionary, quizzes, comparison, and local progress — without the original Flask app.</p>
      <p class="demo-banner">Bundled Lumen and Northwind packs are invented DEMO data, not real languages.</p>
      <a class="primary-language-button" href="#/languages">Choose a language</a>
    </main>
  `;
}

async function renderLanguages(): Promise<void> {
  const languages = await loadCatalog();
  app!.innerHTML = `
    ${nav()}
    <main class="language-page">
      <h1>Languages</h1>
      <p>Each folder under <code>public/languages/</code> is one pack. Replace the demo packs with your own.</p>
      <div class="kit-cards">
        ${languages
          .map(
            (lang) => `
          <a class="kit-card" href="#/language/${encodeURIComponent(lang.id)}">
            <span class="language-eyebrow">${escapeHtml(lang.eyebrow || "Language")}</span>
            <h2>${escapeHtml(lang.displayName)}</h2>
            <p>${escapeHtml(lang.blurb || "")}</p>
            ${lang.demo ? "<small>Demo pack</small>" : ""}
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
    app!.innerHTML = `${nav()}<p>Unknown language pack.</p>`;
    return;
  }
  const progress = loadProgress();
  const done = completedCount(progress, id);
  app!.innerHTML = `
    ${nav()}
    <main class="language-page">
      <a class="back-link" href="#/languages">← All languages</a>
      <section class="language-hero">
        <div class="language-hero-content">
          <span class="language-eyebrow">${escapeHtml(lang.eyebrow || "")}</span>
          <h1>${escapeHtml(lang.displayName)}</h1>
          <p class="language-hero-description">${escapeHtml(lang.blurb || "")}</p>
          ${lang.demoNote ? `<p class="demo-banner">${escapeHtml(lang.demoNote)}</p>` : ""}
          <div class="language-hero-actions">
            <a class="primary-language-button" href="#/learn/${encodeURIComponent(id)}">
              ${done > 0 ? "Continue learning" : "Start learning"} →
            </a>
            <a class="secondary-language-button" href="#/dictionary/${encodeURIComponent(id)}">Dictionary</a>
          </div>
        </div>
      </section>
      <section class="language-facts">
        <article class="fact-card"><span class="fact-label">Region</span><strong>${escapeHtml(lang.region || "—")}</strong></article>
        <article class="fact-card"><span class="fact-label">Family</span><strong>${escapeHtml(lang.family || "—")}</strong></article>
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
    app!.innerHTML = `${nav()}<p>Unknown language pack.</p>`;
    return;
  }
  const progress = loadProgress();
  app!.innerHTML = `
    ${nav()}
    <main class="language-page">
      <a class="back-link" href="#/language/${encodeURIComponent(id)}">← ${escapeHtml(lang.displayName)}</a>
      <h1>Learn ${escapeHtml(lang.displayName)}</h1>
      <p>Complete each level. Progress is stored in this browser only.</p>
      <ol class="kit-levels">
        ${lang.levels
          .map((level) => {
            const row = progress.levels[`${id}:${level.number}`];
            const label = row?.completed ? "Completed" : row?.currentStep ? "In progress" : "Not started";
            return `<li><a href="#/level/${encodeURIComponent(id)}/${level.number}">Level ${level.number} — ${escapeHtml(level.title)} <small>${label}</small></a></li>`;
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
    app!.innerHTML = `${nav()}<p>Unknown level.</p>`;
    return;
  }
  const progress = loadProgress();
  const saved = progress.levels[`${id}:${levelNum}`];
  app!.innerHTML = `
    ${nav()}
    <main class="level-page" id="lesson-config">
      <div class="level-topbar">
        <a class="level-back-link" href="#/learn/${encodeURIComponent(id)}">← Back to ${escapeHtml(lang.displayName)}</a>
        <div class="level-progress-wrap" aria-label="Level progress">
          <div class="level-progress-track"><div class="level-progress-fill" id="level-progress-fill"></div></div>
          <span class="level-progress-text" id="level-progress-text">0%</span>
        </div>
      </div>
      <section class="level-header">
        <span class="level-eyebrow">${escapeHtml(lang.displayName)} course</span>
        <h1>Level ${levelNum} — ${escapeHtml(level.title || "")}</h1>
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
    <main class="language-page">
      <h1>Dictionary</h1>
      <p>Search headwords in the selected pack. Demo packs are constructed.</p>
      <label>Language
        <select id="dict-lang">${languages.map((lang) => `<option value="${lang.id}" ${lang.id === id ? "selected" : ""}>${escapeHtml(lang.displayName)}</option>`).join("")}</select>
      </label>
      <input id="dict-q" type="search" placeholder="Search words" />
      <ul class="kit-dict" id="dict-list"></ul>
    </main>
  `;
  const list = document.getElementById("dict-list")!;
  const query = document.getElementById("dict-q") as HTMLInputElement;
  const select = document.getElementById("dict-lang") as HTMLSelectElement;
  const paint = (rows: DictionaryWord[]) => {
    list.innerHTML = rows
      .map(
        (word) =>
          `<li><button type="button" data-id="${escapeHtml(word.id)}"><strong>${escapeHtml(word.headword)}</strong> — ${escapeHtml(word.gloss)}</button></li>`
      )
      .join("");
  };
  paint(words);
  query.addEventListener("input", () => {
    const q = query.value.toLowerCase();
    paint(words.filter((word) => `${word.headword} ${word.gloss}`.toLowerCase().includes(q)));
  });
  select.addEventListener("change", () => go(`/dictionary/${select.value}`));
  list.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (button) {
      recordDictionaryLookup();
    }
  });
}

async function renderQuiz(selectedId?: string): Promise<void> {
  const languages = await loadCatalog();
  const id = selectedId || languages[0]?.id;
  const words = id ? await loadDictionary(id) : [];
  const pool = words.filter((word) => word.headword && word.gloss);
  const item = pool[Math.floor(Math.random() * Math.max(pool.length, 1))];
  const distractors = pool.filter((word) => word.id !== item?.id).slice(0, 2);
  const options = item ? shuffle([item.gloss, ...distractors.map((word) => word.gloss)]) : [];
  app!.innerHTML = `
    ${nav()}
    <main class="language-page">
      <h1>Practice quiz</h1>
      <p>Multiple-choice meaning checks generated from dictionary JSON. Not a live exam backend.</p>
      <label>Language
        <select id="quiz-lang">${languages.map((lang) => `<option value="${lang.id}" ${lang.id === id ? "selected" : ""}>${escapeHtml(lang.displayName)}</option>`).join("")}</select>
      </label>
      ${
        item
          ? `<div class="learning-card"><h2>What does “${escapeHtml(item.headword)}” mean?</h2>
        <div class="kit-options">${options.map((opt) => `<button type="button" class="quiz-option" data-value="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`).join("")}</div>
        <p id="quiz-feedback" class="feedback-box"></p></div>`
          : "<p>No dictionary words in this pack.</p>"
      }
    </main>
  `;
  document.getElementById("quiz-lang")?.addEventListener("change", (event) => {
    go(`/quiz/${(event.target as HTMLSelectElement).value}`);
  });
  app!.querySelectorAll(".quiz-option").forEach((button) => {
    button.addEventListener("click", () => {
      const choice = (button as HTMLButtonElement).dataset.value;
      const feedback = document.getElementById("quiz-feedback")!;
      if (choice === item?.gloss) {
        feedback.textContent = "Correct.";
        recordQuizPass();
      } else {
        feedback.textContent = `The intended meaning is ${item?.gloss}.`;
      }
    });
  });
}

async function renderCompare(): Promise<void> {
  const languages = await loadCatalog();
  const paint = (a: LanguageManifest, b: LanguageManifest) => `
    ${nav()}
    <main class="language-page compare-page">
      <h1>Compare languages</h1>
      <p>Side-by-side metadata from each pack. Generalized from the original compare page.</p>
      <form class="compare-controls-form" id="compare-form">
        <label>Language A <select id="compare-a">${languages.map((lang) => `<option value="${lang.id}" ${lang.id === a.id ? "selected" : ""}>${escapeHtml(lang.displayName)}</option>`).join("")}</select></label>
        <label>Language B <select id="compare-b">${languages.map((lang) => `<option value="${lang.id}" ${lang.id === b.id ? "selected" : ""}>${escapeHtml(lang.displayName)}</option>`).join("")}</select></label>
      </form>
      <table class="compare-table" id="compare-table">
        <tr><th></th><th>${escapeHtml(a.displayName)}</th><th>${escapeHtml(b.displayName)}</th></tr>
        <tr><th>Region</th><td>${escapeHtml(a.region || "—")}</td><td>${escapeHtml(b.region || "—")}</td></tr>
        <tr><th>Family</th><td>${escapeHtml(a.family || "—")}</td><td>${escapeHtml(b.family || "—")}</td></tr>
        <tr><th>Writing</th><td>${escapeHtml(a.writingSystem || "—")}</td><td>${escapeHtml(b.writingSystem || "—")}</td></tr>
        <tr><th>Levels</th><td>${a.levels.length}</td><td>${b.levels.length}</td></tr>
      </table>
    </main>
  `;
  const first = languages[0];
  const second = languages[1] || languages[0];
  if (!first || !second) {
    app!.innerHTML = `${nav()}<p>Add at least one language pack.</p>`;
    return;
  }
  app!.innerHTML = paint(first, second);
  const refresh = () => {
    const a = languages.find((lang) => lang.id === (document.getElementById("compare-a") as HTMLSelectElement).value)!;
    const b = languages.find((lang) => lang.id === (document.getElementById("compare-b") as HTMLSelectElement).value)!;
    app!.innerHTML = paint(a, b);
    bind();
  };
  const bind = () => {
    document.getElementById("compare-a")?.addEventListener("change", refresh);
    document.getElementById("compare-b")?.addEventListener("change", refresh);
  };
  bind();
}

function renderProgress(): void {
  const store = loadProgress();
  app!.innerHTML = `
    ${nav()}
    <main class="language-page">
      <h1>Progress</h1>
      <p>Stored in <code>localStorage</code> under this browser. There is no account backend.</p>
      <ul>
        <li>Dictionary lookups: ${store.dictionaryLookups}</li>
        <li>Quizzes passed: ${store.quizzesPassed}</li>
        <li>Levels tracked: ${Object.keys(store.levels).length}</li>
      </ul>
      <h2>Achievements</h2>
      <ul>
        ${ACHIEVEMENT_DEFS.map((def) => {
          const on = store.achievements.includes(def.key);
          return `<li><strong>${escapeHtml(def.title)}</strong> — ${escapeHtml(def.description)} ${on ? "(unlocked)" : "(locked)"}</li>`;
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
