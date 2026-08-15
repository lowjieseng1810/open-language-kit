/// <reference types="vite/client" />

type LessonPayload = {
  returnUrl?: string;
  saveUrl?: string;
  saveStepUrl?: string;
  csrfToken?: string;
  savedStep?: number;
  levelCompleted?: boolean;
  replayMode?: boolean;
  steps: unknown[];
};

declare global {
  interface Window {
    LEVEL_LESSON?: LessonPayload;
    OLK_saveStep?: (nextStep: number) => Promise<void>;
    OLK_saveComplete?: () => Promise<void>;
    startOpenLanguageLesson?: () => void;
  }
}

export {};
