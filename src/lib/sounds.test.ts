import { test, expect, describe, beforeEach } from "bun:test";
import { installBrowserEnv } from "../../test/browser-env";
import { installFakeAudio } from "../../test/fake-audio";
import { soundMutedStore } from "./preferences";

// Module rechargé à chaque test : il garde son contexte audio en mémoire
let run = 0;
const loadSounds = () =>
  import(`./sounds.ts?test=${run++}`) as Promise<typeof import("./sounds")>;

let calls: string[];

beforeEach(() => {
  installBrowserEnv();
  calls = installFakeAudio().calls;
});

const starts = () => calls.filter((call) => call.includes(".start("));

describe("sons", () => {
  test("un clic : une note carrée qui glisse de 1000 à 500 Hz en 50 ms", async () => {
    (await loadSounds()).playClickSound();

    expect(calls).toContain("oscillateur#0.type = square");
    expect(calls).toContain("oscillateur#0.frequency.setValueAtTime(1000, 10)");
    expect(calls).toContain(
      "oscillateur#0.frequency.exponentialRampToValueAtTime(500, 10.05)",
    );
    expect(calls).toContain("oscillateur#0.stop(10.05)");
    expect(starts()).toHaveLength(1);
  });

  test("la victoire : quatre notes décalées d'un dixième de seconde", async () => {
    (await loadSounds()).playVictorySound();

    expect(starts()).toEqual([
      "oscillateur#0.start(10)",
      "oscillateur#2.start(10.1)",
      "oscillateur#4.start(10.2)",
      "oscillateur#6.start(10.3)",
    ]);
  });

  test("le whoosh passe par un filtre passe-bas", async () => {
    (await loadSounds()).playWhooshSound();

    expect(calls).toContain("oscillateur#0.connect(filtre#2)");
    expect(calls).toContain("filtre#2.connect(gain#1)");
    expect(calls).toContain("gain#1.connect(destination)");
  });

  test("rien n'est joué quand le son est coupé", async () => {
    soundMutedStore.set(true);
    const sounds = await loadSounds();

    sounds.playClickSound();
    sounds.playVictorySound();

    expect(calls).toEqual([]);
  });
});
