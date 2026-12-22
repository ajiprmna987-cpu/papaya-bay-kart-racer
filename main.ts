// Papaya Bay Kart GP — entry point (Node 22.18+, standard library only).
// Run:  node main.ts
// Copies game/ and screenshots/ into $MAKEFUN_OUTPUT_DIR (default: out/)
// and writes dossier.json describing the staged entry: every staged file
// with its size and sha256, so the hand-in can be checked byte for byte.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";

if (!existsSync("game/index.html")) throw new Error("game/index.html is missing");
const shots = existsSync("screenshots")
  ? readdirSync("screenshots").filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort()
  : [];
if (shots.length < 3 || shots.length > 4)
  throw new Error(`screenshots/ must hold 3 or 4 screenshots, found ${shots.length}`);
for (const shot of shots) {
  const bytes = statSync(join("screenshots", shot)).size;
  if (bytes > 256 * 1024) throw new Error(`screenshots/${shot} is ${bytes} bytes, over the 256 KiB cap`);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync("game", join(outDir, "game"), { recursive: true });
cpSync("screenshots", join(outDir, "screenshots"), { recursive: true });

function listFiles(dir: string, prefix = ""): { path: string; bytes: number; sha256: string }[] {
  const out: { path: string; bytes: number; sha256: string }[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) out.push(...listFiles(full, rel));
    else {
      const data = readFileSync(full);
      out.push({ path: rel, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") });
    }
  }
  return out;
}

const files = listFiles(outDir);
const dossier = {
  title: "Papaya Bay Kart GP",
  competition: "best-kart-racer-game-20261222-1600",
  summary:
    "An original offline kart racer for the desktop browser: eight karts on a starting grid, " +
    "two circuits, item crates (chili boost, bubble shield, coconut drop, starfruit surge, " +
    "magnet snatch), drift boosts, a lap counter and standings, and a three-lap finish you can cross first.",
  play: "game/index.html",
  screenshots: shots.map((s) => `screenshots/${s}`),
  files,
};
writeFileSync(join(outDir, "dossier.json"), JSON.stringify(dossier, null, 2) + "\n");
console.log(
  `Staged ${files.length} files (${files.reduce((a, f) => a + f.bytes, 0)} bytes) ` +
    `and ${shots.length} screenshots into ${outDir}/, dossier.json written.`
);
console.log("Open game/index.html in a desktop browser to race.");
