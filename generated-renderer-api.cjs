require("dotenv").config();

const crypto = require("crypto");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { execFile, spawn } = require("child_process");
const {
  validateEpisodePayload,
  validateSafeJobId,
  validateSafeFilename,
} = require("./episode-validator.cjs");

const PORT = Number(process.env.PORT) || 3011;
const TOKEN = process.env.RENDER_API_TOKEN;
const DEFAULT_EPISODE_RENDERER = (process.env.EPISODE_RENDERER || "hyperframes").toLowerCase();

const PROJECT_DIR = __dirname;
const RENDERER_DIR = path.join(PROJECT_DIR, "generated-renderer");
const COMPONENT_FILE = path.join(RENDERER_DIR, "src", "GeneratedScene.tsx");
const PROPS_DIR = path.join(RENDERER_DIR, "props");
const OUT_DIR = path.join(RENDERER_DIR, "out");
const PUBLIC_JOBS_DIR = path.join(PROJECT_DIR, "public", "jobs");

fs.mkdirSync(PROPS_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

let isRendering = false;
// In-memory job and idempotency stores: queued/running jobs and idempotency keys
// are NOT persisted across API process restarts.
const episodeJobs = new Map();
const episodeQueue = [];
const idempotencyStore = new Map();

function cleanupTempFile(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore cleanup errors
  }
}

function serializeJobStatus(job) {
  const response = {
    job_id: job.job_id,
    episode_id: job.episode_id,
    status: job.status,
    progress: job.progress,
    created_at: job.created_at,
    completed_at: job.completed_at,
  };
  if (job.error) {
    response.error = job.error;
  }
  if (job.status === "completed") {
    response.video_url = `/api/episodes/render/${job.job_id}/video`;
  }
  return response;
}

function processEpisodeQueue() {
  if (isRendering || episodeQueue.length === 0) {
    return;
  }

  const jobId = episodeQueue.shift();
  const job = episodeJobs.get(jobId);
  if (!job) {
    processEpisodeQueue();
    return;
  }

  isRendering = true;
  job.status = "rendering";
  job.progress = 1;

  const propsHostPath = path.join(PROPS_DIR, `${job.job_id}.json`);
  const outputFilename = `${job.job_id}.mp4`;
  const outputHostPath = path.join(OUT_DIR, outputFilename);

  const useRemotion = job.renderer === "remotion";
  const child = useRemotion
    ? spawn(
        "docker",
        [
          "compose",
          "run",
          "--rm",
          "--no-deps",
          "generated-renderer",
          "./node_modules/.bin/remotion",
          "render",
          "ShortEpisode",
          `/app/out/${outputFilename}`,
          `--props=/app/props/${job.job_id}.json`,
          "--concurrency=1",
          "--disallow-parallel-encoding",
          "--overwrite",
        ],
        {
          cwd: RENDERER_DIR,
          windowsHide: true,
        },
      )
    : spawn(
        process.execPath,
        [
          path.join(PROJECT_DIR, "hyperframes-pipeline", "render-episode.mjs"),
          propsHostPath,
          outputHostPath,
        ],
        {
          cwd: PROJECT_DIR,
          windowsHide: true,
        },
      );

  let stderrTail = "";
  const killTimer = setTimeout(() => {
    child.kill();
  }, 30 * 60 * 1000);

  const parseProgress = (chunk) => {
    const text = chunk.toString("utf8");
    const hfLines = text.match(/@hf-progress\s+\{[^\n]+\}/g);
    if (hfLines) {
      try {
        const lastObj = JSON.parse(hfLines[hfLines.length - 1].replace(/^@hf-progress\s+/, ""));
        if (typeof lastObj.pct === "number") {
          job.progress = Math.min(99, Math.max(job.progress, Math.round(lastObj.pct)));
        }
      } catch {}
    }
    const renderMatch = text.match(/Rendered\s+(\d+)\/(\d+)/g);
    if (renderMatch) {
      const last = renderMatch[renderMatch.length - 1];
      const parts = last.match(/Rendered\s+(\d+)\/(\d+)/);
      if (parts) {
        const done = Number(parts[1]);
        const total = Number(parts[2]) || 1;
        job.progress = Math.min(90, Math.max(job.progress, Math.round((done / total) * 90)));
      }
    }
    const encodeMatch = text.match(/Encoded\s+(\d+)\/(\d+)/g);
    if (encodeMatch) {
      const last = encodeMatch[encodeMatch.length - 1];
      const parts = last.match(/Encoded\s+(\d+)\/(\d+)/);
      if (parts) {
        const done = Number(parts[1]);
        const total = Number(parts[2]) || 1;
        job.progress = Math.min(99, Math.max(job.progress, 90 + Math.round((done / total) * 9)));
      }
    }
  };

  child.stdout.on("data", parseProgress);
  child.stderr.on("data", (chunk) => {
    parseProgress(chunk);
    stderrTail = (stderrTail + chunk.toString("utf8")).slice(-4000);
  });

  child.on("error", (err) => {
    clearTimeout(killTimer);
    isRendering = false;
    cleanupTempFile(propsHostPath);
    cleanupTempFile(outputHostPath);
    job.status = "failed";
    job.completed_at = new Date().toISOString();
    job.error = `Failed to start renderer: ${err.message}`;
    processEpisodeQueue();
  });

  child.on("close", (code) => {
    clearTimeout(killTimer);
    isRendering = false;
    cleanupTempFile(propsHostPath);

    if (code !== 0 || !fs.existsSync(outputHostPath)) {
      cleanupTempFile(outputHostPath);
      job.status = "failed";
      job.completed_at = new Date().toISOString();
      job.error =
        stderrTail.trim().slice(-500) ||
        `Render process exited with code ${code}.`;
      processEpisodeQueue();
      return;
    }

    job.status = "completed";
    job.progress = 100;
    job.completed_at = new Date().toISOString();
    processEpisodeQueue();
  });
}

if (!TOKEN) {
  throw new Error("RENDER_API_TOKEN is missing from .env");
}

const server = http.createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");

  const auth = req.headers.authorization;

  if (auth !== `Bearer ${TOKEN}`) {
    res.writeHead(401);
    return res.end(JSON.stringify({ error: "Unauthorized" }));
  }

  const reqPath = (req.url || "/").split("?")[0];

  // Episode Status: GET /api/episodes/render/:jobId
  const statusMatch = reqPath.match(/^\/api\/episodes\/render\/([^/]+)$/);
  if (req.method === "GET" && statusMatch) {
    const jobId = statusMatch[1];
    if (!validateSafeJobId(jobId)) {
      res.writeHead(400);
      return res.end(JSON.stringify({ error: "Invalid job_id." }));
    }
    const job = episodeJobs.get(jobId);
    if (!job) {
      res.writeHead(404);
      return res.end(JSON.stringify({ error: "Job not found." }));
    }
    res.writeHead(200);
    return res.end(JSON.stringify(serializeJobStatus(job)));
  }

  // Episode Video Retrieval: GET /api/episodes/render/:jobId/video
  const videoMatch = reqPath.match(/^\/api\/episodes\/render\/([^/]+)\/video$/);
  if (req.method === "GET" && videoMatch) {
    const jobId = videoMatch[1];
    if (!validateSafeJobId(jobId)) {
      res.writeHead(400);
      return res.end(JSON.stringify({ error: "Invalid job_id." }));
    }
    const job = episodeJobs.get(jobId);
    if (!job) {
      res.writeHead(404);
      return res.end(JSON.stringify({ error: "Job not found." }));
    }
    if (job.status === "queued" || job.status === "rendering") {
      res.writeHead(409);
      return res.end(
        JSON.stringify({
          error: "Render is not finished yet.",
          status: job.status,
          progress: job.progress,
        }),
      );
    }
    if (job.status === "failed") {
      res.writeHead(422);
      return res.end(
        JSON.stringify({
          error: "Render failed.",
          details: job.error,
        }),
      );
    }
    const videoHostPath = path.join(OUT_DIR, `${job.job_id}.mp4`);
    if (!fs.existsSync(videoHostPath)) {
      res.writeHead(404);
      return res.end(JSON.stringify({ error: "Rendered video file not found." }));
    }
    const stats = fs.statSync(videoHostPath);
    res.writeHead(200, {
      "Content-Type": "video/mp4",
      "Content-Length": stats.size,
      "Content-Disposition": `attachment; filename="episode-${job.episode_id}.mp4"`,
    });
    return fs.createReadStream(videoHostPath).pipe(res);
  }

  // Stage Generated Topic Images: POST /api/episodes/stage-visuals
  if (req.method === "POST" && reqPath === "/api/episodes/stage-visuals") {
    let body = "";
    let tooLarge = false;
    req.on("data", (chunk) => {
      body += chunk;
      if (Buffer.byteLength(body) > 25 * 1024 * 1024) {
        tooLarge = true;
        res.writeHead(413);
        res.end(JSON.stringify({ error: "Visual payload too large." }));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (tooLarge) return;
      try {
        const data = JSON.parse(body);
        const jobId = data.job_id;
        if (!validateSafeJobId(jobId)) {
          res.writeHead(400);
          return res.end(JSON.stringify({ error: "Invalid job_id." }));
        }
        const jobDir = path.join(PUBLIC_JOBS_DIR, jobId);
        fs.mkdirSync(jobDir, { recursive: true });
        const saved = {};
        const images = Array.isArray(data.images) ? data.images : [];
        for (const img of images) {
          if (!img || !img.filename || !img.base64) continue;
          const cleanName = path.basename(String(img.filename));
          if (!validateSafeFilename(cleanName)) continue;
          const b64 = String(img.base64).replace(/^data:[^;]+;base64,/, "");
          const buf = Buffer.from(b64, "base64");
          if (buf.length > 0) {
            fs.writeFileSync(path.join(jobDir, cleanName), buf);
            saved[cleanName.replace(/\.[^.]+$/, "")] = cleanName;
          }
        }
        res.writeHead(200);
        return res.end(JSON.stringify({ ok: true, job_id: jobId, staged_visuals: saved }));
      } catch (err) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Audio Preparation (Free local TTS + BGM staging): POST /api/episodes/prepare-audio
  if (req.method === "POST" && reqPath === "/api/episodes/prepare-audio") {
    let body = "";
    let tooLarge = false;
    req.on("data", (chunk) => {
      body += chunk;
      if (Buffer.byteLength(body) > 1024 * 1024) {
        tooLarge = true;
        res.writeHead(413);
        res.end(JSON.stringify({ error: "Payload too large." }));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (tooLarge) return;
      try {
        const data = JSON.parse(body);
        const jobId = data.job_id;
        const captions = Array.isArray(data.captions) ? data.captions : [];
        const targetMs = Number(data.duration_ms) || 26000;
        const topicHint = String(data.topic || "").toLowerCase();

        if (!validateSafeJobId(jobId)) {
          res.writeHead(400);
          return res.end(JSON.stringify({ error: "Invalid job_id." }));
        }
        if (captions.length === 0) {
          res.writeHead(400);
          return res.end(JSON.stringify({ error: "captions array is required." }));
        }
        if (targetMs < 15000 || targetMs > 55000) {
          res.writeHead(400);
          return res.end(JSON.stringify({ error: "duration_ms must be between 15000 and 55000." }));
        }

        const jobDir = path.join(PUBLIC_JOBS_DIR, jobId);
        const tmpDir = path.join(jobDir, "_tts_tmp");
        fs.mkdirSync(tmpDir, { recursive: true });

        const narrationOut = path.join(jobDir, "narration.mp3");
        const bgmOut = path.join(jobDir, "bgm.mp3");
        const kokoroJobFile = path.join(tmpDir, "kokoro-job.json");

        const kokoroJob = {
          voice: data.voice || "am_michael",
          speed: Number(data.speed) || 1.0,
          phrases: captions.map((c, idx) => ({
            text: String(c.text || "").trim(),
            wavPath: path.join(tmpDir, `p${idx}.wav`),
          })),
        };
        fs.writeFileSync(kokoroJobFile, JSON.stringify(kokoroJob, null, 2), "utf8");

        const buildFinalAudio = (durationsMs) => {
          const ffArgs = ["-y"];
          const filters = [];
          const labels = [];
          const actualCaptions = [];

          const totalSpeechMs = durationsMs.reduce((a, b) => a + b, 0);
          const minEpisodeMs = 15000;
          const tailPadMs = 1000;
          const gapCount = Math.max(1, captions.length - 1);
          const naturalTotalMs = Math.max(
            minEpisodeMs,
            Math.min(55000, Math.ceil((totalSpeechMs + gapCount * 240 + tailPadMs) / 1000) * 1000),
          );
          const extraGapBudget = Math.max(0, naturalTotalMs - tailPadMs - totalSpeechMs);
          const gapMs =
            captions.length > 1
              ? Math.min(1000, Math.max(0, Math.floor(extraGapBudget / gapCount)))
              : 0;

          let cursorMs = 0;

          captions.forEach((c, idx) => {
            const wavPath = path.join(tmpDir, `p${idx}.wav`);
            const durMs = durationsMs[idx];
            const startMs = cursorMs;
            const endMs = startMs + durMs;
            cursorMs = idx < captions.length - 1 ? endMs + gapMs : endMs;

            ffArgs.push("-i", wavPath);
            filters.push(`[${idx}:a]adelay=${startMs}|${startMs},aresample=48000[a${idx}]`);
            labels.push(`[a${idx}]`);
            actualCaptions.push({
              text: c.text,
              start_ms: startMs,
              end_ms: endMs,
            });
          });

          const lastEndMs = actualCaptions.length > 0 ? actualCaptions[actualCaptions.length - 1].end_ms : cursorMs;
          if (lastEndMs > 54500) {
            try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
            res.writeHead(422);
            return res.end(JSON.stringify({
              error: `Narration audio (${lastEndMs}ms) exceeds 54500ms safe limit for a Short.`,
              code: "NARRATION_TOO_LONG",
            }));
          }
          const finalMs = Math.max(15000, Math.min(55000, Math.ceil((lastEndMs + tailPadMs) / 1000) * 1000));
          const finalSec = (finalMs / 1000).toFixed(3);
          const voiceMasterChain = "highpass=f=75,lowshelf=f=160:g=2.5,equalizer=f=2800:t=q:w=1.5:g=-2,highshelf=f=9000:g=2,acompressor=threshold=-18dB:ratio=3:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=7";
          const filterStr = `${filters.join(";")};${labels.join("")}amix=inputs=${captions.length}:duration=longest:normalize=0,${voiceMasterChain},apad=whole_dur=${finalSec},atrim=0:${finalSec}[out]`;
          ffArgs.push("-filter_complex", filterStr, "-map", "[out]", "-ar", "48000", "-c:a", "libmp3lame", "-b:a", "256k", narrationOut);

          // Stage curated studio SFX (HyperFrames studio MP3 pack + AI Video Edit WAV pack)
          const hfSfxRoot = path.join(PROJECT_DIR, "hyperframes-pipeline", "sfx");
          const stylesRoot = "C:\\Users\\Asus\\Downloads\\AI Video Edit - Assets\\AI Video Edit - Assets\\Styles folder used in the video";
          const sfxRoot = path.join(stylesRoot, "sound_effects");
          const stagedSfx = {};
          const hfSfxMap = [
            ["whoosh-short.mp3", "sfx_whoosh.mp3"],
            ["whoosh.mp3", "sfx_whoosh_alt.mp3"],
            ["whoosh-cinematic.mp3", "sfx_whoosh_cinematic.mp3"],
            ["pop.mp3", "sfx_pop.mp3"],
            ["click-soft.mp3", "sfx_click.mp3"],
            ["ping.mp3", "sfx_tick.mp3"],
            ["sparkle.mp3", "sfx_chime.mp3"],
            ["impact-bass-1.mp3", "sfx_impact.mp3"],
          ];
          for (const [srcName, dstName] of hfSfxMap) {
            const srcPath = path.join(hfSfxRoot, srcName);
            if (fs.existsSync(srcPath)) {
              try {
                fs.copyFileSync(srcPath, path.join(jobDir, dstName));
                stagedSfx[dstName.replace(/\.(mp3|wav)$/, "")] = dstName;
              } catch {}
            }
          }
          const wavSfxMap = [
            ["c01_transitions__01_silk_air_whoosh_fast.wav", "sfx_whoosh.wav"],
            ["c03_ui_pops__01_soft_wooden_pop.wav", "sfx_pop.wav"],
            ["c04_data_ticks__01_precision_odometer_roll.wav", "sfx_tick.wav"],
            ["c05_payoff_chimes__01_warm_glass_fifth.wav", "sfx_chime.wav"],
            ["c02_tactile_clicks__04_camera_shutter_snap.wav", "sfx_shutter.wav"],
            ["c06_subtle_impacts__01_clean_keynote_sub_hit.wav", "sfx_impact.wav"],
          ];
          for (const [srcName, dstName] of wavSfxMap) {
            const srcPath = path.join(sfxRoot, srcName);
            if (fs.existsSync(srcPath)) {
              try {
                fs.copyFileSync(srcPath, path.join(jobDir, dstName));
                const key = dstName.replace(/\.(mp3|wav)$/, "");
                if (!stagedSfx[key]) stagedSfx[key] = dstName;
              } catch {}
            }
          }

          // Stage topic-matched visuals from stock-assets, 9x16 plates, and B-roll still captures
          const v16x9Root = path.join(stylesRoot, "16x9_widescreen");
          const v9x16Root = path.join(stylesRoot, "9x16_vertical");
          const brollRoot = path.join(stylesRoot, "B rolls");
          const stockRoot = path.join(PROJECT_DIR, "hyperframes-pipeline", "stock-assets");
          const stagedVisuals = {};

          // Preserve any Gemini-generated images already staged for this job
          for (const existingName of ["hero_object.png", "hero_object.jpg", "detail_visual.png", "detail_visual.jpg"]) {
            if (fs.existsSync(path.join(jobDir, existingName))) {
              stagedVisuals[existingName.replace(/\.[^.]+$/, "")] = existingName;
            }
          }

          const visualMap = [];
          if (/firework|night photo|light trail|shutter|iso|blurry/.test(topicHint)) {
            visualMap.push([path.join(stockRoot, "fireworks_crisp.jpg"), "visual_hero.jpg"]);
            visualMap.push([path.join(stockRoot, "galaxy_phone_hero.jpg"), "visual_detail.jpg"]);
          } else if (/samsung|galaxy|s2[0-9]|iphone|phone|ultra|camera|mobile/.test(topicHint)) {
            visualMap.push([path.join(stockRoot, "galaxy_phone_hero.jpg"), "visual_hero.jpg"]);
          } else if (/ai|llm|agent|gemini|claude|model|gpt/.test(topicHint)) {
            visualMap.push([path.join(v9x16Root, "d09_macos_ide_indigo__02_ai_agent_tool_loop_9x16.png"), "visual_diagram.png"]);
          } else if (/docker|ci|cd|deploy|build|bundle|kubernetes/.test(topicHint)) {
            visualMap.push([path.join(v9x16Root, "d06_cad_cyanotype_light__02_docker_multistage_cutaway_9x16.png"), "visual_diagram.png"]);
          } else if (/postgres|sql|database|index/.test(topicHint)) {
            visualMap.push([path.join(v9x16Root, "d07_emerald_quant_telemetry__02_postgres_index_explain_9x16.png"), "visual_diagram.png"]);
          } else if (/git|rebase|diff|branch/.test(topicHint)) {
            visualMap.push([path.join(v9x16Root, "d02_vercel_blueprint_cobalt__01_git_diff_refactor_9x16.png"), "visual_diagram.png"]);
          } else if (/architecture|modular|layer|edge/.test(topicHint)) {
            visualMap.push([path.join(v9x16Root, "d02_vercel_blueprint_cobalt__02_edge_architecture_graph_9x16.png"), "visual_diagram.png"]);
          }

          for (const [srcPath, dstName] of visualMap) {
            if (fs.existsSync(srcPath)) {
              try {
                fs.copyFileSync(srcPath, path.join(jobDir, dstName));
                stagedVisuals[dstName.split(".")[0]] = dstName;
              } catch {}
            }
          }

          // Extract a topic-matched B-roll still frame if visual_detail isn't staged yet
          if (!stagedVisuals.visual_detail && fs.existsSync(brollRoot)) {
            let brollClip = "software_developer_coding_multi_monitor_desk_horizontal_16x9.mp4";
            if (/snapdragon|chip|processor|cpu|hardware|ram/.test(topicHint)) {
              brollClip = "cpu_microchip_circuit_board_macro_horizontal_16x9.mp4";
            } else if (/samsung|galaxy|iphone|phone|app|mobile/.test(topicHint)) {
              brollClip = "hands_scrolling_typing_on_smartphone_closeup_horizontal_16x9.mp4";
            } else if (/ai|robot|agent|llm/.test(topicHint)) {
              brollClip = "humanoid_ai_robot_typing_at_computer_lab_horizontal_16x9.mp4";
            } else if (/server|cloud|network|datacenter/.test(topicHint)) {
              brollClip = "datacenter_server_racks_glowing_corridor_horizontal_16x9.mp4";
            } else if (/code|api|sql|react|typescript/.test(topicHint)) {
              brollClip = "code_typing_on_dark_monitor_closeup_horizontal_16x9.mp4";
            }
            const brollAbs = path.join(brollRoot, brollClip);
            const detailOut = path.join(jobDir, "visual_detail.jpg");
            if (fs.existsSync(brollAbs)) {
              try {
                require("child_process").execFileSync(
                  "ffmpeg",
                  ["-y", "-ss", "1.5", "-i", brollAbs, "-vframes", "1", "-q:v", "2", detailOut],
                  { windowsHide: true, timeout: 15000, stdio: "ignore" }
                );
                if (fs.existsSync(detailOut)) stagedVisuals.visual_detail = "visual_detail.jpg";
              } catch {}
            }
          }

          execFile("ffmpeg", ffArgs, { windowsHide: true, timeout: 60000 }, (ffErr, _so, ffStderr) => {
            if (ffErr) {
              try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
              res.writeHead(500);
              return res.end(JSON.stringify({ error: "Narration mix failed.", details: ffStderr.slice(-1000) }));
            }

            // Warm filtered deep ambient pad + soft room air (12s seamless loop, zero harsh sine buzz)
            const bgmArgs = [
              "-y",
              "-f", "lavfi", "-i", "anoisesrc=color=pink:amplitude=0.12:duration=12",
              "-f", "lavfi", "-i", "sine=frequency=65.41:duration=12",
              "-f", "lavfi", "-i", "sine=frequency=98.00:duration=12",
              "-f", "lavfi", "-i", "sine=frequency=130.81:duration=12",
              "-filter_complex", "[0:a]highpass=f=45,lowpass=f=240,volume=0.45[air];[1:a][2:a][3:a]amix=inputs=3:normalize=1,lowpass=f=210,aecho=0.8:0.9:90:0.4,volume=0.38[pad];[air][pad]amix=inputs=2:normalize=0,afade=in:st=0:d=0.6,afade=out:st=11.4:d=0.6,volume=0.45[out]",
              "-map", "[out]", "-ar", "48000", "-c:a", "libmp3lame", "-b:a", "192k", bgmOut,
            ];
            execFile("ffmpeg", bgmArgs, { windowsHide: true, timeout: 30000 }, (bgmErr, _bso, bgmStderr) => {
              if (bgmErr) {
                try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
                res.writeHead(500);
                return res.end(JSON.stringify({ error: "BGM generation failed.", details: bgmStderr.slice(-1000) }));
              }

              const wordJobFile = path.join(tmpDir, "whisper-job.json");
              fs.writeFileSync(
                wordJobFile,
                JSON.stringify({ narrationPath: narrationOut, captions: actualCaptions }),
                "utf8",
              );

              execFile(
                "python",
                [path.join(PROJECT_DIR, "whisper-words.py"), wordJobFile],
                { cwd: PROJECT_DIR, windowsHide: true, timeout: 30000, maxBuffer: 4 * 1024 * 1024 },
                (wErr, wStdout) => {
                  let enrichedCaptions = actualCaptions;
                  if (!wErr && wStdout) {
                    try {
                      const wp = JSON.parse(wStdout.trim().split("\n").pop());
                      if (wp.ok && Array.isArray(wp.captions)) {
                        enrichedCaptions = wp.captions;
                      }
                    } catch {}
                  }
                  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
                  res.writeHead(200);
                  return res.end(
                    JSON.stringify({
                      job_id: jobId,
                      tts_engine: "kokoro-82m",
                      narration_staged_filename: "narration.mp3",
                      narration_duration_ms: finalMs,
                      bgm_staged_filename: "bgm.mp3",
                      bgm_duration_ms: 12000,
                      actual_captions: enrichedCaptions,
                      staged_sfx: stagedSfx,
                      staged_visuals: stagedVisuals,
                    }),
                  );
                },
              );
            });
          });
        };

        const runKokoroPass = (attempt, onFail) => {
          execFile(
            "node",
            [path.join(PROJECT_DIR, "kokoro-batch.mjs"), kokoroJobFile],
            { cwd: PROJECT_DIR, windowsHide: true, timeout: 180000, maxBuffer: 8 * 1024 * 1024 },
            (kErr, kStdout, kStderr) => {
              if (!kErr) {
                try {
                  const parsed = JSON.parse(kStdout.trim().split("\n").pop());
                  if (parsed.ok && Array.isArray(parsed.results)) {
                    const durs = parsed.results.map((r) => r.durationMs);
                    const speechSum = durs.reduce((a, b) => a + b, 0);
                    if (attempt === 1 && speechSum > 50000) {
                      const tightSpeed = Math.min(1.22, Number(((speechSum / 48000) * kokoroJob.speed).toFixed(2)));
                      if (tightSpeed > kokoroJob.speed) {
                        kokoroJob.speed = tightSpeed;
                        fs.writeFileSync(kokoroJobFile, JSON.stringify(kokoroJob, null, 2), "utf8");
                        return runKokoroPass(2, onFail);
                      }
                    }
                    return buildFinalAudio(durs);
                  }
                } catch {}
              }
              return onFail(kErr, kStderr);
            },
          );
        };

        runKokoroPass(1, (kErr, kStderr) => {
            console.warn("Kokoro fallback to SAPI:", kErr?.message || kStderr);
            const scriptFile = path.join(tmpDir, "gen.ps1");
            const phraseEntries = captions
              .map((c, idx) => {
                const safeText = String(c.text || "").replace(/["`$]/g, " ").trim();
                const startMs = Math.max(0, Math.round(Number(c.start_ms) || 0));
                return `@{ idx=${idx}; ms=${startMs}; text="${safeText}" }`;
              })
              .join(",\n  ");
            const psScript = `
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = 2
$phrases = @(
  ${phraseEntries}
)
foreach ($p in $phrases) {
  $wav = Join-Path "${tmpDir.replace(/\\/g, "\\\\")}" ("p" + $p.idx + ".wav")
  $synth.SetOutputToWaveFile($wav)
  $synth.Speak($p.text)
  $synth.SetOutputToNull()
}
`;
            fs.writeFileSync(scriptFile, psScript, "utf8");
            execFile(
              "powershell.exe",
              ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", scriptFile],
              { windowsHide: true, timeout: 60000 },
              (sErr, _so, sStderr) => {
                if (sErr) {
                  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
                  res.writeHead(500);
                  return res.end(JSON.stringify({ error: "TTS generation failed.", details: sStderr.slice(-1000) }));
                }
                const getWavDurationMs = (wavPath) => {
                  const buf = fs.readFileSync(wavPath);
                  const byteRate = buf.readUInt32LE(28);
                  let offset = 12;
                  while (offset < buf.length - 8) {
                    const chunkId = buf.toString("ascii", offset, offset + 4);
                    const chunkSize = buf.readUInt32LE(offset + 4);
                    if (chunkId === "data") return Math.max(800, Math.round((chunkSize / byteRate) * 1000));
                    offset += 8 + chunkSize;
                  }
                  return 2500;
                };
                return buildFinalAudio(captions.map((_, idx) => getWavDurationMs(path.join(tmpDir, `p${idx}.wav`))));
              },
            );
          },
        );
      } catch (err) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Episode Submission: POST /api/episodes/render
  if (req.method === "POST" && reqPath === "/api/episodes/render") {
    let body = "";
    let tooLarge = false;

    req.on("data", (chunk) => {
      body += chunk;
      if (Buffer.byteLength(body) > 1024 * 1024) {
        tooLarge = true;
        res.writeHead(413);
        res.end(JSON.stringify({ error: "Payload too large." }));
        req.destroy();
      }
    });

    req.on("end", () => {
      if (tooLarge) return;
      try {
        const data = JSON.parse(body);
        const validationErr = validateEpisodePayload(data, PUBLIC_JOBS_DIR);
        if (validationErr) {
          res.writeHead(400);
          return res.end(
            JSON.stringify({
              error: validationErr.message,
              code: validationErr.code,
              details: validationErr.details,
            }),
          );
        }

        const rawKey = req.headers["idempotency-key"];
        const idempotencyKey =
          typeof rawKey === "string" && rawKey.trim().length > 0
            ? rawKey.trim()
            : null;
        const payloadHash = idempotencyKey
          ? crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex")
          : null;

        if (idempotencyKey && idempotencyStore.has(idempotencyKey)) {
          const existing = idempotencyStore.get(idempotencyKey);
          if (existing.payloadHash !== payloadHash) {
            res.writeHead(409);
            return res.end(
              JSON.stringify({
                error: "Idempotency-Key already used with a different payload.",
              }),
            );
          }
          const existingJob = episodeJobs.get(existing.jobId);
          if (existingJob) {
            res.writeHead(200);
            return res.end(
              JSON.stringify({
                ...serializeJobStatus(existingJob),
                status_url: `/api/episodes/render/${existingJob.job_id}`,
                video_url: `/api/episodes/render/${existingJob.job_id}/video`,
              }),
            );
          }
        }

        let jobId;
        do {
          jobId = `ep-${data.episode_id}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
        } while (episodeJobs.has(jobId));

        const propsHostPath = path.join(PROPS_DIR, `${jobId}.json`);
        fs.writeFileSync(propsHostPath, JSON.stringify(data, null, 2), "utf8");

        const job = {
          job_id: jobId,
          episode_id: data.episode_id,
          renderer: (data.renderer || DEFAULT_EPISODE_RENDERER).toLowerCase(),
          status: "queued",
          progress: 0,
          created_at: new Date().toISOString(),
          completed_at: null,
          error: null,
        };

        episodeJobs.set(jobId, job);
        if (idempotencyKey) {
          idempotencyStore.set(idempotencyKey, { payloadHash, jobId });
        }
        episodeQueue.push(jobId);
        processEpisodeQueue();

        res.writeHead(202);
        return res.end(
          JSON.stringify({
            job_id: job.job_id,
            episode_id: job.episode_id,
            status: job.status,
            created_at: job.created_at,
            status_url: `/api/episodes/render/${job.job_id}`,
            video_url: `/api/episodes/render/${job.job_id}/video`,
          }),
        );
      } catch (err) {
        res.writeHead(400);
        return res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  if (req.method !== "POST" || reqPath !== "/render") {
    res.writeHead(404);
    return res.end(JSON.stringify({ error: "Not found" }));
  }

  if (isRendering) {
    res.writeHead(409);
    return res.end(
      JSON.stringify({
        error: "Another render is already running.",
      }),
    );
  }

  let body = "";
  let tooLarge = false;

  req.on("data", (chunk) => {
    body += chunk;

    if (Buffer.byteLength(body) > 1024 * 1024) {
      tooLarge = true;
      req.destroy();
    }
  });

  req.on("end", () => {
    if (tooLarge) return;

    try {
      const data = JSON.parse(body);

      const { episode_id, scene_number, asset_id, code } = data;

      if (
        !Number.isInteger(episode_id) ||
        episode_id <= 0 ||
        !Number.isInteger(asset_id) ||
        asset_id <= 0 ||
        ![3, 5, 7].includes(scene_number)
      ) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({
            error:
              "Invalid episode ID, asset ID, or scene number. Only scenes 3, 5, and 7 are accepted.",
          }),
        );
      }

      if (
        typeof code !== "string" ||
        code.length === 0 ||
        code.length > 50000
      ) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({
            error: "Invalid component source.",
          }),
        );
      }

      const required = [
        "export const GeneratedScene",
        "useCurrentFrame",
        "AbsoluteFill",
      ];

      const missing = required.filter((term) => !code.includes(term));

      if (missing.length > 0) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({
            error: "Generated component is missing required elements.",
            missing,
          }),
        );
      }

      if (
        /\beval\s*\(/.test(code) ||
        /\bnew\s+Function\b/.test(code) ||
        /\bimport\s*\(/.test(code)
      ) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({
            error: "Disallowed dynamic code execution detected.",
          }),
        );
      }

      if (!fs.existsSync(RENDERER_DIR)) {
        throw new Error("Renderer directory does not exist.");
      }

      const outputName = `episode-${episode_id}-scene-${scene_number}.mp4`;

      const duration_seconds = data.duration_seconds;

      if (
        !Number.isInteger(duration_seconds) ||
        ![20, 30, 35].includes(duration_seconds)
      ) {
        res.writeHead(400);
        return res.end(
          JSON.stringify({
            error: "Invalid duration. Allowed: 20, 30, or 35 seconds.",
          }),
        );
      }

      const propsFile = path.join(RENDERER_DIR, "scene-props.json");

      const outputPath = `/app/out/${outputName}`;

      isRendering = true;

      fs.writeFileSync(COMPONENT_FILE, code, "utf8");

      fs.writeFileSync(
        propsFile,
        JSON.stringify({ duration_seconds }, null, 2),
        "utf8",
      );

      console.log(`Starting render: ${outputName}`);

      execFile(
        "docker",
        [
          "compose",
          "run",
          "--rm",
          "--no-deps",
          "generated-renderer",
          "./node_modules/.bin/remotion",
          "render",
          "GeneratedScene",
          outputPath,
          "--props=/app/scene-props.json",
          "--concurrency=1",
          "--disallow-parallel-encoding",
          "--overwrite",
        ],
        {
          cwd: RENDERER_DIR,
          windowsHide: true,
          timeout: 30 * 60 * 1000,
          maxBuffer: 10 * 1024 * 1024,
        },
        (error, stdout, stderr) => {
          isRendering = false;
          processEpisodeQueue();

          if (error) {
            console.error("Render failed:", error.message);
            console.error(stderr);

            res.writeHead(500);
            return res.end(
              JSON.stringify({
                success: false,
                error: "Rendering failed.",
                details: stderr.slice(-4000),
              }),
            );
          }

          const hostOutput = path.join(RENDERER_DIR, "out", outputName);

          if (!fs.existsSync(hostOutput)) {
            res.writeHead(500);
            return res.end(
              JSON.stringify({
                success: false,
                error: "Render completed but output file is missing.",
              }),
            );
          }

          const stats = fs.statSync(hostOutput);

          console.log("Render completed:", hostOutput);

          res.writeHead(200);
          res.end(
            JSON.stringify({
              success: true,
              episode_id,
              scene_number,
              asset_id,
              output: hostOutput,
              size: stats.size,
              stdout: stdout.slice(-2000),
            }),
          );
        },
      );
    } catch (error) {
      isRendering = false;

      res.writeHead(400);
      res.end(
        JSON.stringify({
          error: error.message,
        }),
      );
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Generated renderer API running on port ${PORT}`);
});
