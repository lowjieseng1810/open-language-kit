import {
  emptyProgress,
  levelKey,
  STORAGE_KEY,
  type ProgressStore,
} from "./schema";
import { evaluateAchievements } from "./achievements";

export function loadProgress(): ProgressStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return emptyProgress();
    }
    return { ...emptyProgress(), ...JSON.parse(raw) };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(store: ProgressStore): void {
  const next = evaluateAchievements(store);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}

export function saveStep(languageId: string, level: number, currentStep: number): void {
  const store = loadProgress();
  const key = levelKey(languageId, level);
  const previous = store.levels[key] || { currentStep: 0, completed: false };
  store.levels[key] = {
    currentStep,
    completed: previous.completed,
  };
  saveProgress(store);
}

export function completeLevel(languageId: string, level: number, totalSteps: number): void {
  const store = loadProgress();
  store.levels[levelKey(languageId, level)] = {
    currentStep: totalSteps,
    completed: true,
  };
  saveProgress(store);
}

export function recordDictionaryLookup(): void {
  const store = loadProgress();
  store.dictionaryLookups += 1;
  saveProgress(store);
}

export function recordQuizPass(): void {
  const store = loadProgress();
  store.quizzesPassed += 1;
  saveProgress(store);
}

export function completedCount(store: ProgressStore, languageId: string): number {
  return Object.entries(store.levels).filter(
    ([key, value]) => key.startsWith(`${languageId}:`) && value.completed
  ).length;
}
