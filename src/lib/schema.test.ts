import { describe, expect, it } from "vitest";
import { emptyProgress, levelKey } from "./schema";

describe("schema helpers", () => {
  it("builds a stable level key", () => {
    expect(levelKey("lumen", 2)).toBe("lumen:2");
  });

  it("starts with no completed levels", () => {
    expect(emptyProgress().levels).toEqual({});
  });
});
