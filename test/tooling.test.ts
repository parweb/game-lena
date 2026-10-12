import { test, expect } from "bun:test";
import { existsSync } from "fs";
import { join } from "path";

// Le paquet npm « bun » (dépendance pair de bun-plugin-tailwind) pose un binaire vide
// dans node_modules/.bin : il masquerait le vrai bun dans tous les scripts du projet.
// bunfig.toml désactive l'installation des dépendances pair pour l'éviter.
test("aucun binaire bun dans node_modules ne masque celui du système", () => {
  const shim = join(import.meta.dir, "..", "node_modules", ".bin", "bun");
  expect(existsSync(shim)).toBe(false);
});
