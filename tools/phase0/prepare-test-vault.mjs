import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

const target = resolve(process.argv[2] ?? "/workspace/tutor-dev-vault-phase0");
const marker = join(target, ".tutor-phase0-test-vault");
const markerText = "Disposable Adaptive Learning Phase 0 vault\n";
if (target === "/" || target === "/workspace" || target === "/workspace/tutor") {
  throw new Error("Refusing an unsafe vault target");
}
await mkdir(target, { recursive: true });
const entries = await readdir(target);
if (entries.length && await readFile(marker, "utf8").catch(() => "") !== markerText) {
  throw new Error("Existing directory is not a marked Phase 0 test vault");
}
async function createOnly(path, content) {
  await writeFile(path, content, { flag: "wx" }).catch(error => {
    if (error.code !== "EEXIST") throw error;
  });
}
await createOnly(marker, markerText);
await mkdir(join(target, ".obsidian"), { recursive: true });
await createOnly(join(target, ".obsidian/community-plugins.json"), "[]\n");
await createOnly(join(target, "Welcome.md"), "# Disposable learning test vault\n\nThis vault is for development only. No plugin is installed yet.\n");
console.log(`Prepared isolated test vault: ${target}`);
