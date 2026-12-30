import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildHyperFramesEpisode } from "./build-episode.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
if (args.length < 1) {
  console.error("Usage: node hyperframes-pipeline/render-episode.mjs <episode-props.json> [output.mp4]");
  process.exit(1);
}

const propsPath = path.resolve(args[0]);
const payload = JSON.parse(fs.readFileSync(propsPath, "utf8"));
const jobSlug = payload.job_id || `ep-${payload.episode_id || Date.now()}`;
const workDir = path.join(PROJECT_ROOT, "hyperframes-pipeline", "work", jobSlug);
const outPath = args[1]
  ? path.resolve(args[1])
  : path.join(PROJECT_ROOT, "out", `${jobSlug}-hyperframes.mp4`);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const { totalDur } = buildHyperFramesEpisode(payload, PROJECT_ROOT, workDir);

console.log(`[hyperframes-pipeline] Built ${workDir} (${totalDur}s). Rendering → ${outPath}`);
const cmd = process.platform === "win32" ? "hyperframes.cmd" : "hyperframes";
execFileSync(cmd, ["render", "-o", `"${outPath}"`, "--fps", "30"], {
  cwd: workDir,
  stdio: "inherit",
  shell: process.platform === "win32",
});
console.log(`[hyperframes-pipeline] Render complete: ${outPath}`);
