import { describe, expect, it } from "vitest";
import { defaultDraft, draftToPack } from "./editor";

describe("draftToPack", () => {
  it("emits a course with vocabulary and quiz steps", () => {
    const pack = draftToPack(defaultDraft());
    expect(pack.manifest.displayName).toBe("My Language");
    expect(pack.course["1"].steps[0].type).toBe("vocabulary");
    expect(pack.course["1"].steps[1].type).toBe("quiz");
    expect(pack.dictionary.words[0].headword).toBe("hello");
    expect(pack.manifest.region).toBe("Your region");
    expect(pack.theme.primary).toMatch(/^#/);
  });
});
