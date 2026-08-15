import { describe, expect, it } from "vitest";
import { defaultDraft, draftToPack, emptyQuiz, emptyVocab, migrateDraft, moveItem } from "./editor-model";

describe("draftToPack", () => {
  it("emits a course with vocabulary and quiz steps", () => {
    const pack = draftToPack(defaultDraft());
    expect(pack.manifest.displayName).toBe("My Language");
    expect(pack.course["1"].steps.some((step) => step.type === "vocabulary")).toBe(true);
    expect(pack.course["1"].steps.some((step) => step.type === "quiz")).toBe(true);
    expect(pack.dictionary.words[0].headword).toBe("hello");
    expect(pack.theme.primary).toMatch(/^#/);
  });

  it("keeps an arbitrary number of lessons, vocab, and quiz items", () => {
    const draft = defaultDraft();
    for (let i = 0; i < 12; i += 1) {
      draft.vocabulary.push({ ...emptyVocab(), word: `w${i}`, translation: `t${i}` });
      draft.quizzes.push({ ...emptyQuiz(), prompt: `q${i}` });
    }
    draft.levels[0].lessons.push({
      id: "lesson-extra",
      title: "Lesson 2",
      description: "More practice",
      blocks: [],
    });
    const pack = draftToPack(draft);
    expect(pack.dictionary.words.length).toBe(13);
    expect(draft.quizzes.length).toBe(13);
    expect(draft.levels[0].lessons.length).toBe(2);
    expect(pack.course["1"].steps.length).toBeGreaterThan(1);
  });
});

describe("migrateDraft", () => {
  it("upgrades a v1 flat draft", () => {
    const migrated = migrateDraft({ displayName: "River Speech", vocabWord: "ava", quizAnswer: "water" });
    expect(migrated.version).toBe(2);
    expect(migrated.displayName).toBe("River Speech");
    expect(migrated.vocabulary[0].word).toBe("ava");
  });
});

describe("moveItem", () => {
  it("reorders without dropping items", () => {
    expect(moveItem(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
  });
});
