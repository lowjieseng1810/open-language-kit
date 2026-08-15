import {
  applyTheme,
  defaultDraft,
  defaultTheme,
  downloadJson,
  draftToPack,
  emptyBlock,
  emptyLesson,
  emptyLevel,
  emptyQuiz,
  emptyVocab,
  loadDraft,
  migrateDraft,
  moveItem,
  saveDraft,
  storeFile,
  stripRuntime,
  themeWarnings,
  type BlockType,
  type PackDraft,
  type QuizKind,
} from "./lib/editor";
import { deleteBlob, downloadBlob, getBlob, hydrateMedia } from "./lib/editor-storage";

type Panel = "meta" | "lesson" | "vocab" | "quiz" | "media" | "theme";

type EditorState = {
  draft: PackDraft;
  panel: Panel;
  levelId: string;
  lessonId: string;
  vocabId: string;
  quizId: string;
  mediaKind: "image" | "audio";
  mediaId: string;
  dirty: boolean;
  status: string;
};

const history: string[] = [];
const future: string[] = [];
const MAX_HISTORY = 40;

let state: EditorState;
let host: HTMLElement;
let navHtml = "";

function snapshot(draft: PackDraft): string {
  return JSON.stringify(stripRuntime(draft));
}

function pushHistory(): void {
  history.push(snapshot(state.draft));
  if (history.length > MAX_HISTORY) {
    history.shift();
  }
  future.length = 0;
}

function currentLevel() {
  return state.draft.levels.find((level) => level.id === state.levelId) || state.draft.levels[0];
}

function currentLesson() {
  const level = currentLevel();
  return level?.lessons.find((lesson) => lesson.id === state.lessonId) || level?.lessons[0];
}

function persist(): void {
  saveDraft(state.draft);
  applyTheme(state.draft.theme);
  state.dirty = false;
  state.status = "Draft saved in this browser.";
}

function commit(mutator: (draft: PackDraft) => void, message = "Updated"): void {
  pushHistory();
  mutator(state.draft);
  saveDraft(state.draft);
  applyTheme(state.draft.theme);
  state.dirty = true;
  state.status = message;
  paint();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function field(label: string, name: string, value: string, multiline = false): string {
  if (multiline) {
    return `<label>${escapeHtml(label)}<textarea data-field="${name}">${escapeHtml(value)}</textarea></label>`;
  }
  return `<label>${escapeHtml(label)}<input data-field="${name}" value="${escapeHtml(value)}" /></label>`;
}

function colorField(label: string, name: string, value: string): string {
  return `<label class="color-field">${escapeHtml(label)}<span><input type="color" data-field="${name}" value="${escapeHtml(value)}"><input data-field="${name}" value="${escapeHtml(value)}"></span></label>`;
}

function toolbar(): string {
  return `
    <div class="builder-toolbar">
      <div>
        <p class="page-kicker">Course builder</p>
        <strong>${escapeHtml(state.draft.displayName || "Untitled pack")}</strong>
        ${state.dirty ? '<span class="unsaved">Unsaved changes</span>' : ""}
      </div>
      <div class="kit-actions">
        <button type="button" class="kit-btn ghost" data-act="undo">Undo</button>
        <button type="button" class="kit-btn ghost" data-act="redo">Redo</button>
        <button type="button" class="kit-btn ghost" data-act="save">Save</button>
        <a class="kit-btn ghost" href="#/editor/preview">Preview</a>
        <button type="button" class="kit-btn ghost" data-act="import">Import JSON</button>
        <button type="button" class="kit-btn" data-act="export">Export</button>
      </div>
      <input id="import-json" type="file" accept="application/json" hidden />
    </div>
  `;
}

function tree(): string {
  return `
    <aside class="builder-tree">
      <button type="button" class="${state.panel === "meta" ? "is-on" : ""}" data-act="panel" data-panel="meta">Pack details</button>
      <p class="tree-label">Course</p>
      ${state.draft.levels
        .map(
          (level) => `
        <div class="tree-level">
          <button type="button" class="tree-head" data-act="select-level" data-id="${level.id}">${escapeHtml(level.title)}</button>
          ${level.lessons
            .map(
              (lesson) =>
                `<button type="button" class="${state.lessonId === lesson.id && state.panel === "lesson" ? "is-on" : ""}" data-act="select-lesson" data-level="${level.id}" data-id="${lesson.id}">${escapeHtml(lesson.title)}</button>`
            )
            .join("")}
          <button type="button" class="tiny" data-act="add-lesson" data-id="${level.id}">+ Add lesson</button>
        </div>`
        )
        .join("")}
      <button type="button" class="tiny" data-act="add-level">+ Add level</button>
      <p class="tree-label">Libraries</p>
      <button type="button" class="${state.panel === "vocab" ? "is-on" : ""}" data-act="panel" data-panel="vocab">Vocabulary (${state.draft.vocabulary.length})</button>
      <button type="button" class="${state.panel === "quiz" ? "is-on" : ""}" data-act="panel" data-panel="quiz">Quizzes (${state.draft.quizzes.length})</button>
      <button type="button" class="${state.panel === "media" ? "is-on" : ""}" data-act="panel" data-panel="media">Media (${state.draft.images.length + state.draft.audio.length})</button>
      <button type="button" class="${state.panel === "theme" ? "is-on" : ""}" data-act="panel" data-panel="theme">Theme</button>
    </aside>
  `;
}

function metaPane(): string {
  return `
    <section class="builder-pane">
      <h1>Pack details</h1>
      <p>Browser-only draft. There is no application-level cap on lessons or assets; normal browser storage limits still apply. This page cannot write your git repository.</p>
      ${field("Language name", "displayName", state.draft.displayName)}
      ${field("Short name", "shortName", state.draft.shortName)}
      ${field("Folder id", "id", state.draft.id)}
      ${field("Description", "blurb", state.draft.blurb, true)}
      ${field("Region", "region", state.draft.region)}
      ${field("Family", "family", state.draft.family)}
      ${field("Writing system", "writingSystem", state.draft.writingSystem)}
      ${field("About", "about", state.draft.about, true)}
      <div class="kit-actions">
        <button type="button" class="kit-btn ghost" data-act="new-project">New project</button>
        <button type="button" class="kit-btn ghost" data-act="reset-project">Reset project</button>
      </div>
    </section>
  `;
}

const BLOCK_TYPES: BlockType[] = [
  "heading",
  "text",
  "vocabulary",
  "image",
  "audio",
  "example",
  "dialogue",
  "culture",
  "quiz",
  "multiple-choice",
  "matching",
  "translation",
  "pronunciation",
  "conversation",
  "video",
];

function lessonPane(): string {
  const level = currentLevel();
  const lesson = currentLesson();
  if (!level || !lesson) {
    return `<section class="builder-pane"><p class="empty">Add a level and lesson to start building.</p></section>`;
  }
  return `
    <section class="builder-pane">
      <p class="crumb">${escapeHtml(level.title)} / ${escapeHtml(lesson.title)}</p>
      <h1>Lesson</h1>
      ${field("Lesson title", "lesson.title", lesson.title)}
      ${field("Lesson description", "lesson.description", lesson.description, true)}
      <div class="kit-actions">
        ${BLOCK_TYPES.map((type) => `<button type="button" class="kit-btn ghost" data-act="add-block" data-type="${type}">+ ${type}</button>`).join("")}
      </div>
      ${lesson.blocks
        .map((block, index) => {
          const vocabOptions = state.draft.vocabulary.map((item) => `<option value="${item.id}" ${item.id === block.vocabId ? "selected" : ""}>${escapeHtml(item.word || item.id)}</option>`).join("");
          const quizOptions = state.draft.quizzes.map((item) => `<option value="${item.id}" ${item.id === block.quizId ? "selected" : ""}>${escapeHtml(item.prompt.slice(0, 40) || item.id)}</option>`).join("");
          const imageOptions = state.draft.images.map((item) => `<option value="${item.id}" ${item.id === block.imageId ? "selected" : ""}>${escapeHtml(item.name)}</option>`).join("");
          const audioOptions = state.draft.audio.map((item) => `<option value="${item.id}" ${item.id === block.audioId ? "selected" : ""}>${escapeHtml(item.title || item.name)}</option>`).join("");
          return `
            <article class="block-card">
              <header>
                <strong>${escapeHtml(block.type)}</strong>
                <span>
                  <button type="button" data-act="move-block" data-index="${index}" data-dir="-1">Up</button>
                  <button type="button" data-act="move-block" data-index="${index}" data-dir="1">Down</button>
                  <button type="button" data-act="delete-block" data-index="${index}">Delete</button>
                </span>
              </header>
              ${block.type === "heading" ? field("Heading", `block.${index}.heading`, block.heading) : ""}
              ${block.type === "text" || block.type === "heading" ? field("Text", `block.${index}.text`, block.text, true) : ""}
              ${block.type === "vocabulary" ? `<label>Vocabulary entry<select data-field="block.${index}.vocabId">${vocabOptions}</select></label>` : ""}
              ${block.type === "image" ? `<label>Image<select data-field="block.${index}.imageId"><option value="">None</option>${imageOptions}</select></label>` : ""}
              ${block.type === "audio" ? `<label>Audio<select data-field="block.${index}.audioId"><option value="">None</option>${audioOptions}</select></label>` : ""}
              ${block.type === "example" ? field("Example", `block.${index}.example`, block.example) + field("Meaning", `block.${index}.exampleMeaning`, block.exampleMeaning) : ""}
              ${block.type === "dialogue" || block.type === "conversation" ? field("Dialogue", `block.${index}.dialogue`, block.dialogue, true) : ""}
              ${block.type === "culture" ? field("Culture note", `block.${index}.culture`, block.culture, true) : ""}
              ${block.type === "pronunciation" ? field("Pronunciation", `block.${index}.pronunciation`, block.pronunciation) : ""}
              ${block.type === "video" ? field("External media URL", `block.${index}.videoUrl`, block.videoUrl) : ""}
              ${["quiz", "multiple-choice", "matching", "translation"].includes(block.type) ? `<label>Quiz<select data-field="block.${index}.quizId">${quizOptions}</select></label>` : ""}
            </article>`;
        })
        .join("")}
      <div class="kit-actions">
        <button type="button" class="kit-btn ghost" data-act="delete-lesson">Delete lesson</button>
        <button type="button" class="kit-btn ghost" data-act="delete-level">Delete level</button>
      </div>
    </section>
  `;
}

function vocabPane(): string {
  const item = state.draft.vocabulary.find((row) => row.id === state.vocabId) || state.draft.vocabulary[0];
  return `
    <section class="builder-pane">
      <h1>Vocabulary</h1>
      <button type="button" class="kit-btn" data-act="add-vocab">+ Add vocabulary</button>
      ${state.draft.vocabulary.length === 0 ? `<p class="empty">No entries yet.</p>` : ""}
      <div class="split-list">
        <ul>
          ${state.draft.vocabulary
            .map(
              (row, index) =>
                `<li><button type="button" class="${row.id === item?.id ? "is-on" : ""}" data-act="select-vocab" data-id="${row.id}">${escapeHtml(row.word || "Untitled")}</button>
                <button type="button" data-act="move-vocab" data-index="${index}" data-dir="-1">Up</button>
                <button type="button" data-act="move-vocab" data-index="${index}" data-dir="1">Down</button></li>`
            )
            .join("")}
        </ul>
        ${
          item
            ? `<div>
          ${field("Word", "vocab.word", item.word)}
          ${field("Translation", "vocab.translation", item.translation)}
          ${field("Pronunciation", "vocab.pronunciation", item.pronunciation)}
          ${field("Part of speech", "vocab.partOfSpeech", item.partOfSpeech)}
          ${field("Example sentence", "vocab.example", item.example)}
          ${field("Notes", "vocab.notes", item.notes, true)}
          ${field("Tags", "vocab.tags", item.tags)}
          <label>Image<select data-field="vocab.imageId"><option value="">None</option>${state.draft.images.map((img) => `<option value="${img.id}" ${img.id === item.imageId ? "selected" : ""}>${escapeHtml(img.name)}</option>`).join("")}</select></label>
          <fieldset><legend>Audio references</legend>
            ${state.draft.audio
              .map(
                (clip) =>
                  `<label class="check"><input type="checkbox" data-act="toggle-vocab-audio" data-id="${clip.id}" ${item.audioIds.includes(clip.id) ? "checked" : ""}> ${escapeHtml(clip.title || clip.name)}</label>`
              )
              .join("") || "<p class='empty'>Add audio in Media first.</p>"}
          </fieldset>
          <button type="button" class="kit-btn ghost" data-act="delete-vocab">Delete entry</button>
        </div>`
            : ""
        }
      </div>
    </section>
  `;
}

function quizPane(): string {
  const item = state.draft.quizzes.find((row) => row.id === state.quizId) || state.draft.quizzes[0];
  return `
    <section class="builder-pane">
      <h1>Quizzes</h1>
      <div class="kit-actions">
        <button type="button" class="kit-btn" data-act="add-quiz" data-type="multiple-choice">+ Multiple choice</button>
        <button type="button" class="kit-btn ghost" data-act="add-quiz" data-type="true-false">+ True/false</button>
        <button type="button" class="kit-btn ghost" data-act="add-quiz" data-type="translation">+ Translation</button>
        <button type="button" class="kit-btn ghost" data-act="add-quiz" data-type="matching">+ Matching</button>
      </div>
      <div class="split-list">
        <ul>
          ${state.draft.quizzes
            .map(
              (row, index) =>
                `<li><button type="button" class="${row.id === item?.id ? "is-on" : ""}" data-act="select-quiz" data-id="${row.id}">${escapeHtml(row.prompt.slice(0, 48) || "Question")}</button>
                <button type="button" data-act="move-quiz" data-index="${index}" data-dir="-1">Up</button>
                <button type="button" data-act="move-quiz" data-index="${index}" data-dir="1">Down</button></li>`
            )
            .join("")}
        </ul>
        ${
          item
            ? `<div>
          ${field("Prompt", "quiz.prompt", item.prompt, true)}
          <label>Difficulty<select data-field="quiz.difficulty"><option ${item.difficulty === "easy" ? "selected" : ""}>easy</option><option ${item.difficulty === "medium" ? "selected" : ""}>medium</option><option ${item.difficulty === "hard" ? "selected" : ""}>hard</option></select></label>
          ${field("Points", "quiz.points", String(item.points))}
          ${field("Explanation", "quiz.explanation", item.explanation, true)}
          <label>Image<select data-field="quiz.imageId"><option value="">None</option>${state.draft.images.map((img) => `<option value="${img.id}" ${img.id === item.imageId ? "selected" : ""}>${escapeHtml(img.name)}</option>`).join("")}</select></label>
          <label>Audio<select data-field="quiz.audioId"><option value="">None</option>${state.draft.audio.map((clip) => `<option value="${clip.id}" ${clip.id === item.audioId ? "selected" : ""}>${escapeHtml(clip.title || clip.name)}</option>`).join("")}</select></label>
          ${
            item.type === "matching"
              ? item.matchingPairs
                  .map(
                    (pair, index) =>
                      `<div class="pair">${field(`Left ${index + 1}`, `quiz.pair.${index}.left`, pair.left)}${field("Right", `quiz.pair.${index}.right`, pair.right)}<button type="button" data-act="delete-pair" data-index="${index}">Remove</button></div>`
                  )
                  .join("") + `<button type="button" class="kit-btn ghost" data-act="add-pair">+ Add pair</button>`
              : item.options
                  .map(
                    (option, index) =>
                      `<label class="option-row"><input type="radio" name="correct" data-act="correct" data-index="${index}" ${item.correctIndex === index ? "checked" : ""}> Correct
                      <input data-field="quiz.option.${index}" value="${escapeHtml(option)}">
                      <button type="button" data-act="delete-option" data-index="${index}">Remove</button></label>`
                  )
                  .join("") + (item.type !== "true-false" ? `<button type="button" class="kit-btn ghost" data-act="add-option">+ Add option</button>` : "")
          }
          ${item.type === "translation" ? field("Intended translation", "quiz.translationAnswer", item.translationAnswer) : ""}
          <button type="button" class="kit-btn ghost" data-act="delete-quiz">Delete question</button>
        </div>`
            : `<p class="empty">No questions yet.</p>`
        }
      </div>
    </section>
  `;
}

function mediaPane(): string {
  const images = state.draft.images;
  const audio = state.draft.audio;
  const selectedImage = images.find((item) => item.id === state.mediaId);
  const selectedAudio = audio.find((item) => item.id === state.mediaId);
  return `
    <section class="builder-pane">
      <h1>Media</h1>
      <p>Files stay in this browser (IndexedDB). Export downloads JSON plus original filenames. Huge libraries can hit device storage limits.</p>
      <div class="dropzone" data-act="dropzone" tabindex="0">Drop images or audio here, or use the buttons.</div>
      <div class="kit-actions">
        <button type="button" class="kit-btn" data-act="add-images">+ Add image</button>
        <button type="button" class="kit-btn ghost" data-act="add-audio">+ Add audio</button>
        <input id="image-files" type="file" accept="image/*" multiple hidden />
        <input id="audio-files" type="file" accept="audio/*" multiple hidden />
      </div>
      <h2>Images</h2>
      <div class="thumbs">
        ${images
          .map(
            (item, index) => `
          <button type="button" class="thumb ${item.id === state.mediaId ? "is-on" : ""}" data-act="select-media" data-kind="image" data-id="${item.id}">
            ${item.objectUrl ? `<img src="${item.objectUrl}" alt="${escapeHtml(item.alt || item.name)}">` : `<span>${escapeHtml(item.name)}</span>`}
          </button>
          <span class="thumb-tools">
            <button type="button" data-act="move-image" data-index="${index}" data-dir="-1">Up</button>
            <button type="button" data-act="move-image" data-index="${index}" data-dir="1">Down</button>
          </span>`
          )
          .join("") || `<p class="empty">No images yet.</p>`}
      </div>
      ${
        selectedImage
          ? `<div class="media-detail">
          ${selectedImage.objectUrl ? `<img class="large-preview" src="${selectedImage.objectUrl}" alt="${escapeHtml(selectedImage.alt)}">` : ""}
          ${field("Title", "image.title", selectedImage.title)}
          ${field("Caption", "image.caption", selectedImage.caption)}
          ${field("Alt text", "image.alt", selectedImage.alt)}
          ${field("Description", "image.description", selectedImage.description, true)}
          <label>Associate with lesson<select data-field="image.lessonId"><option value="">None</option>${state.draft.levels.flatMap((level) => level.lessons.map((lesson) => `<option value="${lesson.id}" ${lesson.id === selectedImage.lessonId ? "selected" : ""}>${escapeHtml(lesson.title)}</option>`)).join("")}</select></label>
          <button type="button" class="kit-btn ghost" data-act="replace-image">Replace</button>
          <button type="button" class="kit-btn ghost" data-act="delete-image">Remove</button>
        </div>`
          : ""
      }
      <h2>Audio</h2>
      <ul class="audio-list">
        ${audio
          .map(
            (item, index) => `
          <li class="${item.id === state.mediaId ? "is-on" : ""}">
            <button type="button" data-act="select-media" data-kind="audio" data-id="${item.id}">${escapeHtml(item.title || item.name)}</button>
            ${item.objectUrl ? `<audio controls src="${item.objectUrl}"></audio>` : ""}
            <button type="button" data-act="move-audio" data-index="${index}" data-dir="-1">Up</button>
            <button type="button" data-act="move-audio" data-index="${index}" data-dir="1">Down</button>
          </li>`
          )
          .join("") || `<p class="empty">No audio yet.</p>`}
      </ul>
      ${
        selectedAudio
          ? `<div class="media-detail">
          ${selectedAudio.objectUrl ? `<audio controls src="${selectedAudio.objectUrl}"></audio>` : ""}
          ${field("Title", "audio.title", selectedAudio.title)}
          ${field("Transcript", "audio.transcript", selectedAudio.transcript, true)}
          ${field("Description", "audio.description", selectedAudio.description, true)}
          <label>Attach to<select data-field="audio.attachedKind">
            <option value="none" ${selectedAudio.attachedKind === "none" ? "selected" : ""}>None</option>
            <option value="vocab" ${selectedAudio.attachedKind === "vocab" ? "selected" : ""}>Vocabulary</option>
            <option value="lesson" ${selectedAudio.attachedKind === "lesson" ? "selected" : ""}>Lesson</option>
            <option value="section" ${selectedAudio.attachedKind === "section" ? "selected" : ""}>Section</option>
            <option value="sentence" ${selectedAudio.attachedKind === "sentence" ? "selected" : ""}>Sentence</option>
          </select></label>
          ${field("Attached id", "audio.attachedId", selectedAudio.attachedId)}
          <button type="button" class="kit-btn ghost" data-act="replace-audio">Replace</button>
          <button type="button" class="kit-btn ghost" data-act="delete-audio">Remove</button>
        </div>`
          : ""
      }
    </section>
  `;
}

function themePane(): string {
  const theme = state.draft.theme;
  const warnings = themeWarnings(theme);
  return `
    <section class="builder-pane">
      <h1>Theme</h1>
      <div class="theme-grid">
        ${colorField("Primary", "theme.primary", theme.primary)}
        ${colorField("Secondary", "theme.secondary", theme.secondary)}
        ${colorField("Accent", "theme.accent", theme.accent)}
        ${colorField("Background", "theme.background", theme.background)}
        ${colorField("Surface", "theme.surface", theme.surface)}
        ${colorField("Text", "theme.text", theme.text)}
        ${colorField("Muted text", "theme.muted", theme.muted)}
        ${colorField("Border", "theme.border", theme.border)}
        ${colorField("Button", "theme.button", theme.button)}
        ${colorField("Button text", "theme.buttonText", theme.buttonText)}
      </div>
      <label>Corner radius <input type="range" min="4" max="32" data-field="theme.radius" value="${escapeHtml(theme.radius)}"></label>
      <label>Spacing<select data-field="theme.density"><option ${theme.density === "compact" ? "selected" : ""}>compact</option><option ${theme.density === "comfortable" ? "selected" : ""}>comfortable</option><option ${theme.density === "roomy" ? "selected" : ""}>roomy</option></select></label>
      <label>Typography<select data-field="theme.typeScale"><option value="sm" ${theme.typeScale === "sm" ? "selected" : ""}>Small</option><option value="md" ${theme.typeScale === "md" ? "selected" : ""}>Medium</option><option value="lg" ${theme.typeScale === "lg" ? "selected" : ""}>Large</option></select></label>
      ${warnings.map((item) => `<p class="warn" role="status">${escapeHtml(item)}</p>`).join("")}
      <div class="theme-live"><button class="kit-btn">Preview button</button><p>Live preview uses the current palette.</p></div>
      <button type="button" class="kit-btn ghost" data-act="reset-theme">Reset to default</button>
    </section>
  `;
}

function inspector(): string {
  const pack = draftToPack(state.draft);
  return `
    <aside class="builder-inspect">
      <p class="page-kicker">Live snapshot</p>
      <h2>${escapeHtml(pack.manifest.displayName)}</h2>
      <p>${escapeHtml(pack.manifest.blurb || "")}</p>
      <ul>
        <li>${state.draft.levels.length} levels</li>
        <li>${state.draft.levels.reduce((sum, level) => sum + level.lessons.length, 0)} lessons</li>
        <li>${state.draft.vocabulary.length} vocabulary entries</li>
        <li>${state.draft.quizzes.length} quiz questions</li>
        <li>${state.draft.images.length} images · ${state.draft.audio.length} audio</li>
      </ul>
      <p class="status" role="status">${escapeHtml(state.status)}</p>
    </aside>
  `;
}

function pane(): string {
  if (state.panel === "vocab") {
    return vocabPane();
  }
  if (state.panel === "quiz") {
    return quizPane();
  }
  if (state.panel === "media") {
    return mediaPane();
  }
  if (state.panel === "theme") {
    return themePane();
  }
  if (state.panel === "lesson") {
    return lessonPane();
  }
  return metaPane();
}

function paint(): void {
  applyTheme(state.draft.theme);
  host.innerHTML = `
    ${navHtml}
    ${toolbar()}
    <div class="builder">
      ${tree()}
      ${pane()}
      ${inspector()}
    </div>
  `;
}

function setField(name: string, value: string): void {
  const draft = state.draft;
  const lesson = currentLesson();
  const vocab = draft.vocabulary.find((item) => item.id === state.vocabId) || draft.vocabulary[0];
  const quiz = draft.quizzes.find((item) => item.id === state.quizId) || draft.quizzes[0];
  const image = draft.images.find((item) => item.id === state.mediaId);
  const audio = draft.audio.find((item) => item.id === state.mediaId);
  if (name.startsWith("theme.")) {
    const key = name.slice(6) as keyof PackDraft["theme"];
    (draft.theme as Record<string, string>)[key] = value;
    applyTheme(draft.theme);
    saveDraft(draft);
    state.dirty = true;
    return;
  }
  const assign = (target: object, key: string) => {
    (target as Record<string, unknown>)[key] = key === "points" ? Number(value) || 0 : value;
  };
  if (name in draft && typeof (draft as Record<string, unknown>)[name] === "string") {
    assign(draft, name);
  } else if (name.startsWith("lesson.") && lesson) {
    assign(lesson, name.slice(7));
  } else if (name.startsWith("vocab.") && vocab) {
    assign(vocab, name.slice(6));
  } else if (name.startsWith("quiz.option.") && quiz) {
    const index = Number(name.split(".")[2]);
    quiz.options[index] = value;
  } else if (name.startsWith("quiz.pair.") && quiz) {
    const parts = name.split(".");
    const index = Number(parts[2]);
    const side = parts[3] as "left" | "right";
    quiz.matchingPairs[index][side] = value;
  } else if (name.startsWith("quiz.") && quiz) {
    assign(quiz, name.slice(5));
  } else if (name.startsWith("image.") && image) {
    assign(image, name.slice(6));
  } else if (name.startsWith("audio.") && audio) {
    assign(audio, name.slice(6));
  } else if (name.startsWith("block.") && lesson) {
    const parts = name.split(".");
    const index = Number(parts[1]);
    const key = parts[2];
    (lesson.blocks[index] as Record<string, string>)[key] = value;
  }
  saveDraft(draft);
  state.dirty = true;
}

async function addFiles(files: FileList | File[], kind?: "image" | "audio"): Promise<void> {
  pushHistory();
  for (const file of [...files]) {
    const stored = await storeFile(file);
    if ((kind || file.type).startsWith("image") || kind === "image") {
      state.draft.images.push({
        id: stored.id,
        name: stored.name,
        blobKey: stored.blobKey,
        objectUrl: stored.objectUrl,
        caption: "",
        alt: stored.name,
        title: stored.name,
        description: "",
        lessonId: state.lessonId || "",
      });
      state.mediaKind = "image";
      state.mediaId = stored.id;
    } else {
      state.draft.audio.push({
        id: stored.id,
        name: stored.name,
        blobKey: stored.blobKey,
        objectUrl: stored.objectUrl,
        title: stored.name,
        transcript: "",
        description: "",
        attachedKind: "none",
        attachedId: "",
      });
      state.mediaKind = "audio";
      state.mediaId = stored.id;
    }
  }
  state.panel = "media";
  saveDraft(state.draft);
  state.dirty = true;
  state.status = "Media added. Files stay in this browser until you export.";
  paint();
}

async function exportPack(): Promise<void> {
  const pack = draftToPack(state.draft);
  downloadJson("manifest.json", pack.manifest);
  downloadJson("course.json", pack.course);
  downloadJson("dictionary.json", pack.dictionary);
  downloadJson("theme.json", pack.theme);
  downloadJson("editor-draft.json", stripRuntime(state.draft));
  downloadJson("asset-paths.json", {
    note: "Place exported media files at these relative paths. Browser storage is limited by the device; this app does not impose a media count cap.",
    paths: pack.assets,
  });
  for (const item of state.draft.images) {
    const blob = await getBlob(item.blobKey || item.id);
    if (blob) {
      downloadBlob(item.name || `${item.id}.png`, blob);
    }
  }
  for (const item of state.draft.audio) {
    const blob = await getBlob(item.blobKey || item.id);
    if (blob) {
      downloadBlob(item.name || `${item.id}.mp3`, blob);
    }
  }
  state.status = "Exported JSON. Copy files into public/languages/<id>/.";
  paint();
}

function onClick(event: Event): void {
  const button = (event.target as HTMLElement).closest("[data-act]") as HTMLElement | null;
  if (!button) {
    return;
  }
  const act = button.dataset.act;
  if (act === "panel") {
    state.panel = button.dataset.panel as Panel;
    paint();
    return;
  }
  if (act === "select-level") {
    state.levelId = button.dataset.id || "";
    state.lessonId = currentLevel()?.lessons[0]?.id || "";
    state.panel = "lesson";
    paint();
    return;
  }
  if (act === "select-lesson") {
    state.levelId = button.dataset.level || state.levelId;
    state.lessonId = button.dataset.id || "";
    state.panel = "lesson";
    paint();
    return;
  }
  if (act === "add-level") {
    commit((draft) => draft.levels.push(emptyLevel(`Level ${draft.levels.length + 1}`)), "Level added");
    state.levelId = state.draft.levels.at(-1)!.id;
    state.lessonId = state.draft.levels.at(-1)!.lessons[0].id;
    state.panel = "lesson";
    paint();
    return;
  }
  if (act === "add-lesson") {
    const level = state.draft.levels.find((item) => item.id === button.dataset.id);
    if (level) {
      commit(() => level.lessons.push(emptyLesson(`Lesson ${level.lessons.length + 1}`)), "Lesson added");
      state.levelId = level.id;
      state.lessonId = level.lessons.at(-1)!.id;
      state.panel = "lesson";
      paint();
    }
    return;
  }
  if (act === "add-block") {
    const lesson = currentLesson();
    if (lesson) {
      commit(() => lesson.blocks.push(emptyBlock(button.dataset.type as BlockType)), "Block added");
    }
    return;
  }
  if (act === "move-block") {
    const lesson = currentLesson();
    if (lesson) {
      commit(() => {
        lesson.blocks = moveItem(lesson.blocks, Number(button.dataset.index), Number(button.dataset.dir) as -1 | 1);
      });
    }
    return;
  }
  if (act === "delete-block") {
    const lesson = currentLesson();
    if (lesson && confirm("Delete this block?")) {
      commit(() => {
        lesson.blocks.splice(Number(button.dataset.index), 1);
      }, "Block deleted");
    }
    return;
  }
  if (act === "delete-lesson" && confirm("Delete this lesson?")) {
    const level = currentLevel();
    if (level) {
      commit(() => {
        level.lessons = level.lessons.filter((item) => item.id !== state.lessonId);
        if (!level.lessons.length) {
          level.lessons.push(emptyLesson());
        }
        state.lessonId = level.lessons[0].id;
      });
    }
    return;
  }
  if (act === "delete-level" && confirm("Delete this level?")) {
    commit((draft) => {
      draft.levels = draft.levels.filter((item) => item.id !== state.levelId);
      if (!draft.levels.length) {
        draft.levels.push(emptyLevel());
      }
      state.levelId = draft.levels[0].id;
      state.lessonId = draft.levels[0].lessons[0].id;
    });
    return;
  }
  if (act === "add-vocab") {
    commit((draft) => draft.vocabulary.push(emptyVocab()));
    state.vocabId = state.draft.vocabulary.at(-1)!.id;
    state.panel = "vocab";
    paint();
    return;
  }
  if (act === "select-vocab") {
    state.vocabId = button.dataset.id || "";
    state.panel = "vocab";
    paint();
    return;
  }
  if (act === "move-vocab") {
    commit((draft) => {
      draft.vocabulary = moveItem(draft.vocabulary, Number(button.dataset.index), Number(button.dataset.dir) as -1 | 1);
    });
    return;
  }
  if (act === "delete-vocab" && confirm("Delete this vocabulary entry?")) {
    commit((draft) => {
      draft.vocabulary = draft.vocabulary.filter((item) => item.id !== state.vocabId);
      state.vocabId = draft.vocabulary[0]?.id || "";
    });
    return;
  }
  if (act === "toggle-vocab-audio") {
    const vocab = state.draft.vocabulary.find((item) => item.id === state.vocabId);
    const id = button.dataset.id || "";
    if (vocab) {
      commit(() => {
        vocab.audioIds = vocab.audioIds.includes(id) ? vocab.audioIds.filter((item) => item !== id) : [...vocab.audioIds, id];
      });
    }
    return;
  }
  if (act === "add-quiz") {
    commit((draft) => draft.quizzes.push(emptyQuiz(button.dataset.type as QuizKind)));
    state.quizId = state.draft.quizzes.at(-1)!.id;
    state.panel = "quiz";
    paint();
    return;
  }
  if (act === "select-quiz") {
    state.quizId = button.dataset.id || "";
    paint();
    return;
  }
  if (act === "move-quiz") {
    commit((draft) => {
      draft.quizzes = moveItem(draft.quizzes, Number(button.dataset.index), Number(button.dataset.dir) as -1 | 1);
    });
    return;
  }
  if (act === "delete-quiz" && confirm("Delete this question?")) {
    commit((draft) => {
      draft.quizzes = draft.quizzes.filter((item) => item.id !== state.quizId);
      state.quizId = draft.quizzes[0]?.id || "";
    });
    return;
  }
  if (act === "add-option") {
    const quiz = state.draft.quizzes.find((item) => item.id === state.quizId);
    if (quiz) {
      commit(() => quiz.options.push("New option"));
    }
    return;
  }
  if (act === "delete-option") {
    const quiz = state.draft.quizzes.find((item) => item.id === state.quizId);
    if (quiz) {
      commit(() => quiz.options.splice(Number(button.dataset.index), 1));
    }
    return;
  }
  if (act === "correct") {
    const quiz = state.draft.quizzes.find((item) => item.id === state.quizId);
    if (quiz) {
      commit(() => {
        quiz.correctIndex = Number(button.dataset.index);
      });
    }
    return;
  }
  if (act === "add-pair") {
    const quiz = state.draft.quizzes.find((item) => item.id === state.quizId);
    if (quiz) {
      commit(() => quiz.matchingPairs.push({ left: "", right: "" }));
    }
    return;
  }
  if (act === "delete-pair") {
    const quiz = state.draft.quizzes.find((item) => item.id === state.quizId);
    if (quiz) {
      commit(() => quiz.matchingPairs.splice(Number(button.dataset.index), 1));
    }
    return;
  }
  if (act === "add-images") {
    host.querySelector<HTMLInputElement>("#image-files")?.click();
    return;
  }
  if (act === "add-audio") {
    host.querySelector<HTMLInputElement>("#audio-files")?.click();
    return;
  }
  if (act === "select-media") {
    state.mediaKind = button.dataset.kind as "image" | "audio";
    state.mediaId = button.dataset.id || "";
    paint();
    return;
  }
  if (act === "move-image") {
    commit((draft) => {
      draft.images = moveItem(draft.images, Number(button.dataset.index), Number(button.dataset.dir) as -1 | 1);
    });
    return;
  }
  if (act === "move-audio") {
    commit((draft) => {
      draft.audio = moveItem(draft.audio, Number(button.dataset.index), Number(button.dataset.dir) as -1 | 1);
    });
    return;
  }
  if (act === "delete-image" && confirm("Remove this image from the draft?")) {
    const image = state.draft.images.find((item) => item.id === state.mediaId);
    commit((draft) => {
      draft.images = draft.images.filter((item) => item.id !== state.mediaId);
    });
    if (image) {
      void deleteBlob(image.blobKey || image.id);
    }
    return;
  }
  if (act === "delete-audio" && confirm("Remove this audio clip from the draft?")) {
    const clip = state.draft.audio.find((item) => item.id === state.mediaId);
    commit((draft) => {
      draft.audio = draft.audio.filter((item) => item.id !== state.mediaId);
    });
    if (clip) {
      void deleteBlob(clip.blobKey || clip.id);
    }
    return;
  }
  if (act === "replace-image") {
    host.querySelector<HTMLInputElement>("#image-files")?.click();
    return;
  }
  if (act === "replace-audio") {
    host.querySelector<HTMLInputElement>("#audio-files")?.click();
    return;
  }
  if (act === "save") {
    persist();
    paint();
    return;
  }
  if (act === "export") {
    void exportPack();
    return;
  }
  if (act === "import") {
    host.querySelector<HTMLInputElement>("#import-json")?.click();
    return;
  }
  if (act === "new-project" && confirm("Start a new pack? Unsaved media in IndexedDB stays until you delete it.")) {
    commit(() => {
      state.draft = defaultDraft();
    }, "New project");
    syncSelection();
    paint();
    return;
  }
  if (act === "reset-project" && confirm("Reset to the starter pack?")) {
    commit(() => {
      state.draft = defaultDraft();
    }, "Reset");
    syncSelection();
    paint();
    return;
  }
  if (act === "reset-theme") {
    commit((draft) => {
      draft.theme = defaultTheme();
    }, "Theme reset");
    return;
  }
  if (act === "undo") {
    const previous = history.pop();
    if (previous) {
      future.push(snapshot(state.draft));
      state.draft = migrateDraft(JSON.parse(previous));
      saveDraft(state.draft);
      paint();
    }
    return;
  }
  if (act === "redo") {
    const next = future.pop();
    if (next) {
      history.push(snapshot(state.draft));
      state.draft = migrateDraft(JSON.parse(next));
      saveDraft(state.draft);
      paint();
    }
  }
}

function onInput(event: Event): void {
  const field = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  if (!field.dataset.field) {
    return;
  }
  setField(field.dataset.field, field.value);
  if (field.dataset.field.startsWith("theme.") || field.dataset.field === "displayName") {
    const inspect = host.querySelector(".builder-inspect h2");
    if (inspect && field.dataset.field === "displayName") {
      inspect.textContent = field.value;
    }
  }
}

let abort: AbortController | null = null;

function bind(): void {
  abort?.abort();
  abort = new AbortController();
  const { signal } = abort;
  host.addEventListener("click", (event) => {
    if (!host.querySelector(".builder")) {
      return;
    }
    onClick(event);
  }, { signal });
  host.addEventListener("input", (event) => {
    if (!host.querySelector(".builder")) {
      return;
    }
    onInput(event);
  }, { signal });
  host.addEventListener("change", (event) => {
    if (!host.querySelector(".builder")) {
      return;
    }
    const input = event.target as HTMLInputElement;
    if (input.id === "image-files" && input.files?.length) {
      void addFiles(input.files, "image");
    }
    if (input.id === "audio-files" && input.files?.length) {
      void addFiles(input.files, "audio");
    }
    if (input.id === "import-json" && input.files?.[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          commit(() => {
            state.draft = migrateDraft(parsed.draft || parsed);
          }, "Imported JSON");
          syncSelection();
          paint();
        } catch {
          state.status = "Could not import that JSON file.";
          paint();
        }
      };
      reader.readAsText(input.files[0]);
    }
  }, { signal });
  host.addEventListener("dragover", (event) => {
    if ((event.target as HTMLElement).closest("[data-act=dropzone]")) {
      event.preventDefault();
    }
  }, { signal });
  host.addEventListener("drop", (event) => {
    const zone = (event.target as HTMLElement).closest("[data-act=dropzone]");
    if (!zone) {
      return;
    }
    event.preventDefault();
    const files = event.dataTransfer?.files;
    if (files?.length) {
      void addFiles(files);
    }
  }, { signal });
}

function syncSelection(): void {
  state.levelId = state.draft.levels[0]?.id || "";
  state.lessonId = state.draft.levels[0]?.lessons[0]?.id || "";
  state.vocabId = state.draft.vocabulary[0]?.id || "";
  state.quizId = state.draft.quizzes[0]?.id || "";
  state.mediaId = state.draft.images[0]?.id || state.draft.audio[0]?.id || "";
}

export function renderPreview(root: HTMLElement, chrome: string, draft: PackDraft): void {
  applyTheme(draft.theme);
  const pack = draftToPack(draft);
  root.innerHTML = `
    ${chrome}
    <main class="page-shell preview-shell">
      <p class="page-kicker">Live preview</p>
      <h1>${escapeHtml(pack.manifest.displayName)}</h1>
      <p>${escapeHtml(pack.manifest.blurb || "")}</p>
      <p class="demo-banner">This preview uses the editor draft in this browser. It does not replace shipped packs until you export files into the repo.</p>
      ${draft.levels
        .map(
          (level) => `
        <section class="preview-level">
          <h2>${escapeHtml(level.title)}</h2>
          ${level.lessons
            .map(
              (lesson) => `
            <article class="preview-lesson">
              <h3>${escapeHtml(lesson.title)}</h3>
              <p>${escapeHtml(lesson.description)}</p>
              ${lesson.blocks
                .map((block) => {
                  if (block.type === "image") {
                    const image = draft.images.find((item) => item.id === block.imageId);
                    return image?.objectUrl ? `<figure><img src="${image.objectUrl}" alt="${escapeHtml(image.alt)}"><figcaption>${escapeHtml(image.caption)}</figcaption></figure>` : `<p class="empty">Image block — add media in the editor.</p>`;
                  }
                  if (block.type === "audio") {
                    const clip = draft.audio.find((item) => item.id === block.audioId);
                    return clip?.objectUrl ? `<audio controls src="${clip.objectUrl}"></audio><p>${escapeHtml(clip.transcript)}</p>` : `<p class="empty">Audio block — add media in the editor.</p>`;
                  }
                  if (block.type === "vocabulary") {
                    const vocab = draft.vocabulary.find((item) => item.id === block.vocabId);
                    return vocab ? `<p><strong>${escapeHtml(vocab.word)}</strong> — ${escapeHtml(vocab.translation)}</p>` : "";
                  }
                  if (block.type === "culture") {
                    return `<aside class="culture">${escapeHtml(block.culture)}</aside>`;
                  }
                  if (block.type === "quiz" || block.type === "multiple-choice") {
                    const quiz = draft.quizzes.find((item) => item.id === block.quizId);
                    return quiz ? `<div class="preview-quiz"><p>${escapeHtml(quiz.prompt)}</p><ul>${quiz.options.map((option) => `<li>${escapeHtml(option)}</li>`).join("")}</ul></div>` : "";
                  }
                  return `<p>${escapeHtml(block.heading || block.text || block.example || block.dialogue)}</p>`;
                })
                .join("")}
            </article>`
            )
            .join("")}
        </section>`
        )
        .join("")}
      <section>
        <h2>Vocabulary</h2>
        <ul>${pack.dictionary.words.map((word) => `<li><strong>${escapeHtml(word.headword)}</strong> — ${escapeHtml(word.gloss)}</li>`).join("")}</ul>
      </section>
      <a class="kit-btn ghost" href="#/editor">Back to editor</a>
    </main>
  `;
}

export async function mountEditor(root: HTMLElement, chrome: string): Promise<void> {
  host = root;
  navHtml = chrome;
  const draft = await hydrateMedia(loadDraft());
  state = {
    draft,
    panel: "meta",
    levelId: "",
    lessonId: "",
    vocabId: "",
    quizId: "",
    mediaKind: "image",
    mediaId: "",
    dirty: false,
    status: "Draft loaded from this browser.",
  };
  syncSelection();
  applyTheme(state.draft.theme);
  paint();
  bind();
}
