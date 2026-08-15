import type { CourseLevel, DictionaryWord, LanguageManifest } from "./schema";

export const DRAFT_KEY = "olk-author-draft";

export type ThemeDraft = {
  primary: string;
  accent: string;
  background: string;
  text: string;
  surface: string;
  button: string;
  radius: string;
};

export type PackDraft = {
  id: string;
  displayName: string;
  shortName: string;
  blurb: string;
  region: string;
  family: string;
  writingSystem: string;
  about: string;
  levelTitle: string;
  lessonDescription: string;
  vocabWord: string;
  vocabMeaning: string;
  example: string;
  prompt: string;
  quizQuestion: string;
  quizAnswer: string;
  quizWrong: string;
  imageName: string;
  imagePreview: string;
  audioRef: string;
  cultureNote: string;
  theme: ThemeDraft;
};

export function defaultDraft(): PackDraft {
  return {
    id: "my-language",
    displayName: "My Language",
    shortName: "MYL",
    blurb: "A starter pack you can edit in the browser.",
    region: "Your region",
    family: "Unspecified",
    writingSystem: "Latin",
    about: "Replace this constructed example with community-reviewed content.",
    levelTitle: "First words",
    lessonDescription: "Learn one vocabulary item, then check yourself.",
    vocabWord: "hello",
    vocabMeaning: "a greeting",
    example: "Hello, friend.",
    prompt: "What does this word mean?",
    quizQuestion: "hello",
    quizAnswer: "a greeting",
    quizWrong: "goodbye",
    imageName: "",
    imagePreview: "",
    audioRef: "assets/audio/hello.mp3",
    cultureNote: "Add a cultural or usage note here.",
    theme: {
      primary: "#173d2e",
      accent: "#efd77e",
      background: "#07141c",
      text: "#e8eef5",
      surface: "#0c241c",
      button: "#d6b04d",
      radius: "16",
    },
  };
}

export function loadDraft(): PackDraft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) {
      return defaultDraft();
    }
    return { ...defaultDraft(), ...JSON.parse(raw), theme: { ...defaultDraft().theme, ...JSON.parse(raw).theme } };
  } catch {
    return defaultDraft();
  }
}

export function saveDraft(draft: PackDraft): void {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function applyTheme(theme: ThemeDraft): void {
  const root = document.documentElement;
  root.style.setProperty("--olk-primary", theme.primary);
  root.style.setProperty("--olk-accent", theme.accent);
  root.style.setProperty("--olk-bg", theme.background);
  root.style.setProperty("--olk-text", theme.text);
  root.style.setProperty("--olk-surface", theme.surface);
  root.style.setProperty("--olk-button", theme.button);
  root.style.setProperty("--olk-radius", `${theme.radius}px`);
}

export function draftToPack(draft: PackDraft): {
  manifest: LanguageManifest;
  course: Record<string, CourseLevel>;
  dictionary: { words: DictionaryWord[] };
  theme: ThemeDraft;
  assets: string[];
} {
  const id = draft.id.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-") || "my-language";
  return {
    manifest: {
      id,
      displayName: draft.displayName,
      demo: true,
      demoNote: "Created in the browser Language Pack Editor. Review before publishing.",
      eyebrow: draft.shortName,
      blurb: draft.blurb,
      region: draft.region,
      family: draft.family,
      writingSystem: draft.writingSystem,
      about: draft.about,
      levels: [{ number: 1, title: draft.levelTitle }],
    },
    course: {
      "1": {
        title: draft.levelTitle,
        steps: [
          {
            type: "vocabulary",
            title: draft.vocabWord,
            instruction: draft.lessonDescription,
            word: draft.vocabWord,
            meaning: draft.vocabMeaning,
            note: draft.example,
          },
          {
            type: "quiz",
            question: draft.prompt || `What does "${draft.quizQuestion}" mean?`,
            instruction: "Choose the correct answer.",
            options: [draft.quizAnswer, draft.quizWrong],
            correctIndex: 0,
            hint: draft.cultureNote,
            correctFeedback: "Correct.",
            wrongFeedback: `The intended meaning is ${draft.quizAnswer}.`,
          },
        ],
      },
    },
    dictionary: {
      words: [
        {
          id: `${id}-1`,
          headword: draft.vocabWord,
          gloss: draft.vocabMeaning,
          example: draft.example,
          notes: draft.cultureNote,
        },
      ],
    },
    theme: draft.theme,
    assets: [
      draft.imageName ? `public/languages/${id}/assets/${draft.imageName}` : "(no image selected — add later)",
      `public/languages/${id}/${draft.audioRef}`,
    ],
  };
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
