import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { env } from "@huggingface/transformers";
import { KokoroTTS } from "file:///C:/Users/Asus/flow-mcp/node_modules/kokoro-js/dist/kokoro.js";

// Batch Kokoro-82M neural TTS generator: loads model once and synthesizes all phrases cleanly.
const inputPath = process.argv[2];
const job = JSON.parse(readFileSync(inputPath, "utf8"));

const cacheDir = join(homedir(), ".flow-mcp", "models", "kokoro");
env.cacheDir = cacheDir;

const RATE = 24000;
function trimSilence(a) {
  const loud = (x) => Math.abs(x) > 0.01;
  let start = a.findIndex(loud);
  if (start < 0) return a.subarray(0, 0);
  let end = a.length - 1;
  while (end > start && !loud(a[end])) end--;
  const margin = Math.round(RATE * 0.035);
  return a.subarray(Math.max(0, start - margin), Math.min(a.length, end + 1 + margin));
}

function writeWav(samples, outPath) {
  const wav = Buffer.alloc(44 + samples.length * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + samples.length * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples.length * 2, 40);
  let at = 44;
  for (let i = 0; i < samples.length; i++) {
    wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), at);
    at += 2;
  }
  writeFileSync(outPath, wav);
}

const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
  dtype: "q8",
  device: "cpu",
});

const voice = job.voice || "am_michael";
const speed = job.speed || 1.0;
const results = [];

for (let i = 0; i < job.phrases.length; i++) {
  const text = String(job.phrases[i].text || "").trim() || "Next.";
  const outWav = job.phrases[i].wavPath;
  const generated = await tts.generate(text, { voice, speed });
  const trimmed = trimSilence(generated.audio);
  writeWav(trimmed, outWav);
  const durationMs = Math.max(800, Math.round((trimmed.length / RATE) * 1000));
  results.push({ index: i, durationMs, wavPath: outWav });
}

console.log(JSON.stringify({ ok: true, results }));
