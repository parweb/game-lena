import { test, expect, describe, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../test/browser-env";
import {
  checkParentalPin,
  getParentalPin,
  setParentalPin,
} from "./preferences";

beforeEach(installBrowserEnv);

describe("code de l'espace parents", () => {
  test("vaut 1234 tant qu'il n'a pas été changé", () => {
    expect(getParentalPin()).toBe("1234");
  });

  test("se change et se relit", () => {
    expect(setParentalPin("4321")).toBe(true);
    expect(getParentalPin()).toBe("4321");
    expect(localStorage.getItem("game-lena-parental-pin")).toBe("4321");
  });

  test("refuse ce qui n'est pas un code à 4 chiffres", () => {
    expect(setParentalPin("123")).toBe(false);
    expect(setParentalPin("12345")).toBe(false);
    expect(setParentalPin("abcd")).toBe(false);
    expect(getParentalPin()).toBe("1234");
  });

  test("vérifie un code saisi", () => {
    expect(checkParentalPin("1234")).toBe(true);
    setParentalPin("4321");
    expect(checkParentalPin("1234")).toBe(false);
    expect(checkParentalPin("4321")).toBe(true);
  });
});
