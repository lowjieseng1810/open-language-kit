export type LessonStep = {
  type: "scene" | "discover" | "respond" | "vocabulary" | "quiz" | "conversation" | string;
  [key: string]: unknown;
};

export type CourseLevel = {
  title?: string;
  steps: LessonStep[];
};

export type LanguageManifest = {
  id: string;
  displayName: string;
  demo?: boolean;
  demoNote?: string;
  eyebrow?: string;
  blurb?: string;
  region?: string;
  family?: string;
  writingSystem?: string;
  vitality?: string;
  about?: string;
  levels: { number: number; title: string }[];
};

export type DictionaryWord = {
  id: string;
  headword: string;
  gloss: string;
  category?: string;
  example?: string;
  pronunciation?: string;
  notes?: string;
};

export type ProgressStore = {
  levels: Record<string, { currentStep: number; completed: boolean }>;
  dictionaryLookups: number;
  quizzesPassed: number;
  achievements: string[];
};

export const STORAGE_KEY = "open-language-kit-progress";

export function emptyProgress(): ProgressStore {
  return {
    levels: {},
    dictionaryLookups: 0,
    quizzesPassed: 0,
    achievements: [],
  };
}

export function levelKey(languageId: string, level: number): string {
  return `${languageId}:${level}`;
}
