// Hand-in program for Lantern of the Drowned Archive.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier, so the
// dossier the judge reads is exactly the one the gate rebuilds.
// Paths resolve from this file's own location, never from the cwd, and
// only the output directory's contents are cleared — never the directory.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

function clearOutputContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTreeInto(sourceName: string): void {
  const source = join(repoRoot, sourceName);
  if (!existsSync(source)) {
    throw new Error("missing " + sourceName + "/ beside main.ts");
  }
  cpSync(source, join(outputDir, sourceName), { recursive: true });
}

clearOutputContents(outputDir);
copyTreeInto("game");
copyTreeInto("screenshots");

const shotCount = readdirSync(join(outputDir, "screenshots"))
  .filter((name) => !name.startsWith(".")).length;
if (shotCount < 3 || shotCount > 4) {
  throw new Error("screenshots/ must hold 3 or 4 images, found " + shotCount);
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log("dossier.json written: " + dossier.length + " bytes");
