import type { CourseLevel, DictionaryWord, LanguageManifest, LessonStep } from "./schema";

export const DRAFT_KEY = "olk-author-draft";
export const DRAFT_VERSION = 2 as const;

export type ThemeDraft = {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
  muted: string;
  surface: string;
  border: string;
  button: string;
  buttonText: string;
  radius: string;
  density: "compact" | "comfortable" | "roomy";
  typeScale: "sm" | "md" | "lg";
};

export type MediaImage = {
  id: string;
  name: string;
  blobKey: string;
  objectUrl?: string;
  caption: string;
  alt: string;
  title: string;
  description: string;
  lessonId: string;
};

export type MediaAudio = {
  id: string;
  name: string;
  blobKey: string;
  objectUrl?: string;
  title: string;
  transcript: string;
  description: string;
  attachedKind: "none" | "vocab" | "lesson" | "section" | "sentence";
  attachedId: string;
};

export type VocabEntry = {
  id: string;
  word: string;
  translation: string;
  pronunciation: string;
  partOfSpeech: string;
  example: string;
  notes: string;
  imageId: string;
  audioIds: string[];
  tags: string;
};

export type QuizKind = "multiple-choice" | "true-false" | "translation" | "matching";

export type MatchingPair = { left: string; right: string };

export type QuizQuestion = {
  id: string;
  type: QuizKind;
  prompt: string;
  options: string[];
  correctIndex: number;
  matchingPairs: MatchingPair[];
  translationAnswer: string;
  explanation: string;
  imageId: string;
  audioId: string;
  difficulty: "easy" | "medium" | "hard";
  points: number;
};

export type BlockType =
  | "heading"
  | "text"
  | "vocabulary"
  | "image"
  | "audio"
  | "example"
  | "dialogue"
  | "culture"
  | "quiz"
  | "multiple-choice"
  | "matching"
  | "translation"
  | "pronunciation"
  | "conversation"
  | "video";

export type ContentBlock = {
  id: string;
  type: BlockType;
  heading: string;
  text: string;
  vocabId: string;
  imageId: string;
  audioId: string;
  example: string;
  exampleMeaning: string;
  dialogue: string;
  culture: string;
  quizId: string;
  videoUrl: string;
  pronunciation: string;
};

export type LessonDraft = {
  id: string;
  title: string;
  description: string;
  blocks: ContentBlock[];
};

export type LevelDraft = {
  id: string;
  title: string;
  lessons: LessonDraft[];
};

export type PackDraft = {
  version: typeof DRAFT_VERSION;
  id: string;
  displayName: string;
  shortName: string;
  blurb: string;
  region: string;
  family: string;
  writingSystem: string;
  about: string;
  levels: LevelDraft[];
  vocabulary: VocabEntry[];
  quizzes: QuizQuestion[];
  images: MediaImage[];
  audio: MediaAudio[];
  theme: ThemeDraft;
};

export function newId(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const next = [...items];
  const target = index + direction;
  if (target < 0 || target >= next.length) {
    return next;
  }
  const [row] = next.splice(index, 1);
  next.splice(target, 0, row);
  return next;
}

export function defaultTheme(): ThemeDraft {
  return {
    primary: "#173d2e",
    secondary: "#1d4f5c",
    accent: "#efd77e",
    background: "#07141c",
    text: "#e8eef5",
    muted: "#9bb0c4",
    surface: "#0c241c",
    border: "#2a4a40",
    button: "#d6b04d",
    buttonText: "#142018",
    radius: "16",
    density: "comfortable",
    typeScale: "md",
  };
}

export function emptyBlock(type: BlockType): ContentBlock {
  return {
    id: newId("block"),
    type,
    heading: type === "heading" ? "Section" : "",
    text: type === "text" ? "Write lesson text here." : "",
    vocabId: "",
    imageId: "",
    audioId: "",
    example: "",
    exampleMeaning: "",
    dialogue: type === "dialogue" || type === "conversation" ? "A: Hello\nB: Hello" : "",
    culture: type === "culture" ? "Add a cultural or usage note." : "",
    quizId: "",
    videoUrl: "",
    pronunciation: "",
  };
}

export function emptyLesson(title = "Lesson 1"): LessonDraft {
  return {
    id: newId("lesson"),
    title,
    description: "Describe what learners will practice.",
    blocks: [emptyBlock("heading"), emptyBlock("text")],
  };
}

export function emptyLevel(title = "Level 1"): LevelDraft {
  return {
    id: newId("level"),
    title,
    lessons: [emptyLesson("Lesson 1")],
  };
}

export function emptyVocab(): VocabEntry {
  return {
    id: newId("vocab"),
    word: "",
    translation: "",
    pronunciation: "",
    partOfSpeech: "",
    example: "",
    notes: "",
    imageId: "",
    audioIds: [],
    tags: "",
  };
}

export function emptyQuiz(type: QuizKind = "multiple-choice"): QuizQuestion {
  return {
    id: newId("quiz"),
    type,
    prompt: type === "true-false" ? "This statement is true." : "What does this word mean?",
    options: type === "true-false" ? ["True", "False"] : ["Correct meaning", "Distractor"],
    correctIndex: 0,
    matchingPairs: type === "matching" ? [{ left: "hello", right: "a greeting" }] : [],
    translationAnswer: "",
    explanation: "",
    imageId: "",
    audioId: "",
    difficulty: "easy",
    points: 1,
  };
}

export function defaultDraft(): PackDraft {
  const vocab = { ...emptyVocab(), word: "hello", translation: "a greeting", example: "Hello, friend." };
  const quiz = {
    ...emptyQuiz(),
    prompt: 'What does "hello" mean?',
    options: ["a greeting", "goodbye"],
    explanation: "hello is a greeting in this constructed pack.",
  };
  const lesson = emptyLesson("First words");
  lesson.blocks = [
    { ...emptyBlock("heading"), heading: "First words" },
    { ...emptyBlock("text"), text: "Learn one vocabulary item, then check yourself." },
    { ...emptyBlock("vocabulary"), vocabId: vocab.id },
    { ...emptyBlock("example"), example: "Hello, friend.", exampleMeaning: "a greeting" },
    { ...emptyBlock("quiz"), quizId: quiz.id },
    { ...emptyBlock("culture"), culture: "Add a cultural or usage note here." },
  ];
  return {
    version: DRAFT_VERSION,
    id: "my-language",
    displayName: "My Language",
    shortName: "MYL",
    blurb: "A starter pack you can edit in the browser.",
    region: "Your region",
    family: "Unspecified",
    writingSystem: "Latin",
    about: "Replace this constructed example with community-reviewed content.",
    levels: [{ ...emptyLevel("Level 1"), lessons: [lesson] }],
    vocabulary: [vocab],
    quizzes: [quiz],
    images: [],
    audio: [],
    theme: defaultTheme(),
  };
}

export function migrateDraft(raw: unknown): PackDraft {
  const base = defaultDraft();
  if (!raw || typeof raw !== "object") {
    return base;
  }
  const data = raw as Record<string, unknown>;
  if (data.version === DRAFT_VERSION && Array.isArray(data.levels)) {
    return {
      ...base,
      ...(data as Partial<PackDraft>),
      theme: { ...defaultTheme(), ...(data.theme as ThemeDraft | undefined) },
      images: Array.isArray(data.images) ? (data.images as MediaImage[]) : [],
      audio: Array.isArray(data.audio) ? (data.audio as MediaAudio[]) : [],
      vocabulary: Array.isArray(data.vocabulary) ? (data.vocabulary as VocabEntry[]) : base.vocabulary,
      quizzes: Array.isArray(data.quizzes) ? (data.quizzes as QuizQuestion[]) : base.quizzes,
      levels: data.levels as LevelDraft[],
    };
  }
  const lesson = emptyLesson(String(data.levelTitle || "First words"));
  const vocab = {
    ...emptyVocab(),
    word: String(data.vocabWord || "hello"),
    translation: String(data.vocabMeaning || "a greeting"),
    example: String(data.example || ""),
    notes: String(data.cultureNote || ""),
  };
  const quiz = {
    ...emptyQuiz(),
    prompt: String(data.prompt || data.quizQuestion || "What does this word mean?"),
    options: [String(data.quizAnswer || "a greeting"), String(data.quizWrong || "goodbye")],
  };
  lesson.blocks = [
    { ...emptyBlock("heading"), heading: lesson.title },
    { ...emptyBlock("text"), text: String(data.lessonDescription || "") },
    { ...emptyBlock("vocabulary"), vocabId: vocab.id },
    { ...emptyBlock("quiz"), quizId: quiz.id },
    { ...emptyBlock("culture"), culture: String(data.cultureNote || "") },
  ];
  return {
    ...base,
    id: String(data.id || base.id),
    displayName: String(data.displayName || base.displayName),
    shortName: String(data.shortName || base.shortName),
    blurb: String(data.blurb || base.blurb),
    region: String(data.region || base.region),
    family: String(data.family || base.family),
    writingSystem: String(data.writingSystem || base.writingSystem),
    about: String(data.about || base.about),
    levels: [{ ...emptyLevel("Level 1"), lessons: [lesson] }],
    vocabulary: [vocab],
    quizzes: [quiz],
    theme: { ...defaultTheme(), ...(data.theme as ThemeDraft | undefined) },
  };
}

export function packId(draft: PackDraft): string {
  return draft.id.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-") || "my-language";
}

function vocabById(draft: PackDraft, id: string): VocabEntry | undefined {
  return draft.vocabulary.find((item) => item.id === id);
}

function quizById(draft: PackDraft, id: string): QuizQuestion | undefined {
  return draft.quizzes.find((item) => item.id === id);
}

function imageById(draft: PackDraft, id: string): MediaImage | undefined {
  return draft.images.find((item) => item.id === id);
}

function audioById(draft: PackDraft, id: string): MediaAudio | undefined {
  return draft.audio.find((item) => item.id === id);
}

function blockToSteps(draft: PackDraft, block: ContentBlock, lessonTitle: string): LessonStep[] {
  const image = imageById(draft, block.imageId);
  const audio = audioById(draft, block.audioId);
  const mediaNote = [image ? `Image: ${image.name}` : "", audio ? `Audio: ${audio.name}` : ""]
    .filter(Boolean)
    .join(" · ");

  switch (block.type) {
    case "heading":
      return [{ type: "scene", title: block.heading || lessonTitle, instruction: block.text || "Continue.", buttonText: "Continue" }];
    case "text":
      return [{ type: "scene", title: lessonTitle, instruction: block.text || "Read this section.", description: block.text, buttonText: "Continue" }];
    case "vocabulary": {
      const vocab = vocabById(draft, block.vocabId) || draft.vocabulary[0];
      if (!vocab) {
        return [];
      }
      return [
        {
          type: "vocabulary",
          title: vocab.word || "Word",
          instruction: "Remember this word.",
          word: vocab.word,
          meaning: vocab.translation,
          note: vocab.example,
          pronunciation: vocab.pronunciation,
          hint: vocab.notes,
          buttonText: "Continue",
        },
      ];
    }
    case "image":
      return [{ type: "scene", title: image?.title || "Image", instruction: image?.caption || image?.alt || "Look at this illustration.", description: mediaNote, buttonText: "Continue" }];
    case "audio":
      return [{ type: "scene", title: audio?.title || "Audio", instruction: audio?.transcript || "Listen to this clip.", description: mediaNote, buttonText: "Continue" }];
    case "example":
      return [
        {
          type: "vocabulary",
          title: "Example",
          instruction: "Study this example sentence.",
          word: block.example,
          meaning: block.exampleMeaning,
          note: mediaNote,
          buttonText: "Continue",
        },
      ];
    case "dialogue":
    case "conversation":
      return [
        {
          type: "conversation",
          title: "Dialogue",
          instruction: "Read this exchange.",
          description: block.dialogue,
          buttonText: "Continue",
        },
      ];
    case "culture":
      return [{ type: "scene", title: "Culture note", instruction: block.culture, buttonText: "Continue" }];
    case "pronunciation":
      return [
        {
          type: "vocabulary",
          title: "Pronunciation",
          instruction: "Say this aloud.",
          word: block.pronunciation || block.text,
          meaning: block.text,
          buttonText: "Continue",
        },
      ];
    case "video":
      return [{ type: "scene", title: "Media", instruction: block.videoUrl ? `External media: ${block.videoUrl}` : "Add a media URL.", buttonText: "Continue" }];
    case "quiz":
    case "multiple-choice":
    case "matching":
    case "translation": {
      const quiz = quizById(draft, block.quizId) || draft.quizzes[0];
      if (!quiz) {
        return [];
      }
      if (quiz.type === "matching") {
        const options = quiz.matchingPairs.map((pair) => `${pair.left} → ${pair.right}`);
        return [
          {
            type: "quiz",
            title: quiz.prompt,
            instruction: "Choose the matching pair.",
            question: quiz.prompt,
            options: options.length ? options : ["No pairs yet"],
            correctIndex: 0,
            hint: quiz.explanation,
            correctFeedback: "Correct.",
            wrongFeedback: quiz.explanation || "Try again.",
            continueText: "Continue",
          },
        ];
      }
      if (quiz.type === "translation") {
        return [
          {
            type: "quiz",
            title: quiz.prompt,
            instruction: "Choose the translation.",
            question: quiz.prompt,
            options: quiz.options.length ? quiz.options : [quiz.translationAnswer || "Answer"],
            correctIndex: Math.max(0, quiz.correctIndex),
            hint: quiz.explanation,
            correctFeedback: "Correct.",
            wrongFeedback: quiz.translationAnswer || quiz.explanation || "Check the intended translation.",
            continueText: "Continue",
          },
        ];
      }
      return [
        {
          type: "quiz",
          title: quiz.prompt,
          instruction: "Choose the correct answer.",
          question: quiz.prompt,
          options: quiz.options.length ? quiz.options : ["Option A", "Option B"],
          correctIndex: Math.max(0, Math.min(quiz.correctIndex, Math.max(quiz.options.length - 1, 0))),
          hint: quiz.explanation,
          correctFeedback: "Correct.",
          wrongFeedback: quiz.explanation || "That is not the intended answer.",
          continueText: "Continue",
        },
      ];
    }
    default:
      return [];
  }
}

export function draftToPack(draft: PackDraft): {
  manifest: LanguageManifest;
  course: Record<string, CourseLevel>;
  dictionary: { words: DictionaryWord[] };
  theme: ThemeDraft;
  assets: string[];
  draft: PackDraft;
} {
  const id = packId(draft);
  const course: Record<string, CourseLevel> = {};
  draft.levels.forEach((level, index) => {
    const steps: LessonStep[] = [];
    level.lessons.forEach((lesson) => {
      steps.push({
        type: "scene",
        title: lesson.title,
        instruction: lesson.description || `Begin ${lesson.title}.`,
        buttonText: "Start",
      });
      lesson.blocks.forEach((block) => {
        steps.push(...blockToSteps(draft, block, lesson.title));
      });
    });
    course[String(index + 1)] = { title: level.title, steps };
  });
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
      levels: draft.levels.map((level, index) => ({ number: index + 1, title: level.title })),
    },
    course,
    dictionary: {
      words: draft.vocabulary.map((item, index) => ({
        id: `${id}-${index + 1}`,
        headword: item.word,
        gloss: item.translation,
        pronunciation: item.pronunciation,
        category: item.partOfSpeech,
        example: item.example,
        notes: item.notes,
      })),
    },
    theme: draft.theme,
    assets: [
      ...draft.images.map((item) => `public/languages/${id}/assets/${item.name || `${item.id}.img`}`),
      ...draft.audio.map((item) => `public/languages/${id}/assets/${item.name || `${item.id}.audio`}`),
    ],
    draft,
  };
}

function parseHex(color: string): [number, number, number] | null {
  const value = color.replace("#", "");
  if (value.length !== 6) {
    return null;
  }
  const n = Number.parseInt(value, 16);
  if (Number.isNaN(n)) {
    return null;
  }
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function channel(value: number): number {
  const scaled = value / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

export function contrastRatio(a: string, b: string): number {
  const left = parseHex(a);
  const right = parseHex(b);
  if (!left || !right) {
    return 21;
  }
  const lum = (rgb: [number, number, number]) => 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
  const l1 = lum(left) + 0.05;
  const l2 = lum(right) + 0.05;
  return Math.max(l1, l2) / Math.min(l1, l2);
}

export function themeWarnings(theme: ThemeDraft): string[] {
  const warnings: string[] = [];
  if (contrastRatio(theme.text, theme.background) < 4.5) {
    warnings.push("Text may be hard to read on the background.");
  }
  if (contrastRatio(theme.buttonText, theme.button) < 3) {
    warnings.push("Button label may be hard to read on the button color.");
  }
  return warnings;
}

export function applyTheme(theme: ThemeDraft): void {
  const root = document.documentElement;
  const density = theme.density === "compact" ? "8px" : theme.density === "roomy" ? "18px" : "12px";
  const scale = theme.typeScale === "sm" ? "0.92" : theme.typeScale === "lg" ? "1.12" : "1";
  root.style.setProperty("--olk-primary", theme.primary);
  root.style.setProperty("--olk-secondary", theme.secondary);
  root.style.setProperty("--olk-accent", theme.accent);
  root.style.setProperty("--olk-bg", theme.background);
  root.style.setProperty("--olk-text", theme.text);
  root.style.setProperty("--olk-muted", theme.muted);
  root.style.setProperty("--olk-surface", theme.surface);
  root.style.setProperty("--olk-border", theme.border);
  root.style.setProperty("--olk-button", theme.button);
  root.style.setProperty("--olk-button-text", theme.buttonText);
  root.style.setProperty("--olk-radius", `${theme.radius}px`);
  root.style.setProperty("--olk-gap", density);
  root.style.setProperty("--olk-scale", scale);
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

export function stripRuntime(draft: PackDraft): PackDraft {
  return {
    ...draft,
    images: draft.images.map(({ objectUrl: _url, ...rest }) => rest),
    audio: draft.audio.map(({ objectUrl: _url, ...rest }) => rest),
  };
}
