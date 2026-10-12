import { test, expect, describe } from "bun:test";
import { getBadge, getNextBadge, getProgressToNextBadge } from "./badges";

describe("getBadge", () => {
  test("attribue le badge selon les seuils", () => {
    expect(getBadge(0).id).toBe("bronze");
    expect(getBadge(99).id).toBe("bronze");
    expect(getBadge(100).id).toBe("argent");
    expect(getBadge(499).id).toBe("argent");
    expect(getBadge(500).id).toBe("or");
    expect(getBadge(1000).id).toBe("diamant");
    expect(getBadge(50000).id).toBe("diamant");
  });
});

describe("getNextBadge", () => {
  test("donne le badge suivant", () => {
    expect(getNextBadge(0)?.id).toBe("argent");
    expect(getNextBadge(750)?.id).toBe("diamant");
  });

  test("vaut null au dernier badge", () => {
    expect(getNextBadge(1000)).toBeNull();
  });
});

describe("getProgressToNextBadge", () => {
  test("mesure la progression à l'intérieur du palier courant", () => {
    expect(getProgressToNextBadge(0)).toBe(0);
    expect(getProgressToNextBadge(50)).toBe(50);
    expect(getProgressToNextBadge(300)).toBe(50);
    expect(getProgressToNextBadge(750)).toBe(50);
  });

  test("vaut 100 au dernier badge", () => {
    expect(getProgressToNextBadge(1000)).toBe(100);
  });
});
