import type { ProgressStore } from "./schema";

export const ACHIEVEMENT_DEFS = [
  {
    key: "first_lesson",
    title: "First lesson",
    description: "Complete any course level.",
    category: "learning",
  },
  {
    key: "dictionary_curious",
    title: "Dictionary curious",
    description: "Open three dictionary entries.",
    category: "dictionary",
  },
  {
    key: "quiz_start",
    title: "Quiz start",
    description: "Finish one practice quiz.",
    category: "quiz",
  },
] as const;

export function evaluateAchievements(store: ProgressStore): ProgressStore {
  const unlocked = new Set(store.achievements);
  const completedLevels = Object.values(store.levels).filter((row) => row.completed).length;
  if (completedLevels >= 1) {
    unlocked.add("first_lesson");
  }
  if (store.dictionaryLookups >= 3) {
    unlocked.add("dictionary_curious");
  }
  if (store.quizzesPassed >= 1) {
    unlocked.add("quiz_start");
  }
  return { ...store, achievements: [...unlocked] };
}
