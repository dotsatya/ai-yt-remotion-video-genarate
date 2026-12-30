import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SFX_DIR = path.join(__dirname, "sfx");
const STOCK_DIR = path.join(__dirname, "stock-assets");
const ASSETS_BASE = "C:\\Users\\Asus\\Downloads\\AI Video Edit - Assets\\AI Video Edit - Assets\\Styles folder used in the video";
const STYLES_9X16_DIR = path.join(ASSETS_BASE, "9x16_vertical");
const BROLL_DIR = path.join(ASSETS_BASE, "B rolls");

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function resolveAsset(projectRoot, jobId, filename) {
  if (!filename) return null;
  const candidates = [
    path.join(projectRoot, "public", "jobs", String(jobId), filename),
    path.join(projectRoot, "public", filename),
    path.join(projectRoot, "generated-renderer", "public", filename),
    path.join(STOCK_DIR, filename),
    path.join(STYLES_9X16_DIR, filename),
    path.isAbsolute(filename) ? filename : null,
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function stageFile(srcPath, destDir, fallbackName) {
  if (!srcPath || !fs.existsSync(srcPath)) return null;
  fs.mkdirSync(destDir, { recursive: true });
  const name = fallbackName || path.basename(srcPath);
  fs.copyFileSync(srcPath, path.join(destDir, name));
  return `assets/${name}`;
}

function extractBrollStill(brollFile, outJpgAbs, timeSec = 1.5) {
  const src = path.join(BROLL_DIR, brollFile);
  if (!fs.existsSync(src)) return false;
  try {
    execFileSync(
      "ffmpeg",
      ["-y", "-ss", String(timeSec), "-i", src, "-vframes", "1", "-q:v", "2", outJpgAbs],
      { stdio: "ignore", timeout: 15000 }
    );
    return fs.existsSync(outJpgAbs);
  } catch {
    return false;
  }
}

function renderTopicIcon(kind, color = "#00d4ff", size = 34) {
  const k = String(kind || "sparkles").toLowerCase();
  const c = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;
  const icons = {
    phone: `<svg ${c}><rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M12 18h.01"/></svg>`,
    smartphone: `<svg ${c}><rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M12 18h.01"/></svg>`,
    camera: `<svg ${c}><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`,
    zoom: `<svg ${c}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>`,
    cpu: `<svg ${c}><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/></svg>`,
    chip: `<svg ${c}><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/></svg>`,
    zap: `<svg ${c}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    speed: `<svg ${c}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    gauge: `<svg ${c}><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>`,
    battery: `<svg ${c}><rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2"/><path d="M10 10l-2 2h4l-2 2"/></svg>`,
    code: `<svg ${c}><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    layers: `<svg ${c}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
    database: `<svg ${c}><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>`,
    shield: `<svg ${c}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
    rocket: `<svg ${c}><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>`,
    trending: `<svg ${c}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
    clock: `<svg ${c}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    youtube: `<svg ${c}><rect x="2" y="5" width="20" height="14" rx="4"/><polygon points="10 9 16 12 10 15 10 9" fill="${color}"/></svg>`,
    sparkles: `<svg ${c}><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>`,
  };
  return icons[k] || icons.sparkles;
}

function inferIcon(text, sceneType) {
  const t = String(text || "").toLowerCase();
  if (/100x|zoom|telephoto|optical/.test(t)) return "zoom";
  if (/camera|photo|night|shutter|iso|focus|lens|pro mode/.test(t)) return "camera";
  if (/snapdragon|chip|processor|cpu|npu|neural|silicon/.test(t)) return "cpu";
  if (/speed|fast|instant|launch|app|performance|latency/.test(t)) return "zap";
  if (/battery|charg|watt|mah|power/.test(t)) return "battery";
  if (/code|sql|react|api|function|script|git/.test(t)) return "code";
  if (/layer|modular|architecture|stack|system/.test(t)) return "layers";
  if (/database|postgres|index|query|storage/.test(t)) return "database";
  if (/samsung|galaxy|iphone|ultra|phone|s2[0-9]/.test(t)) return "phone";
  if (sceneType === "stat_callout") return "gauge";
  if (sceneType === "cta_outro") return "youtube";
  return "sparkles";
}

function extractBrandTags(text) {
  const t = text.toLowerCase();
  const tags = [];
  if (/samsung|galaxy/.test(t)) tags.push("SAMSUNG GALAXY");
  if (/s21|s22|s23|s24|s25|s26/.test(t)) tags.push("ULTRA COMPARISON");
  if (/oppo/.test(t)) tags.push("OPPO FIND");
  if (/iphone|apple/.test(t)) tags.push("APPLE IPHONE");
  if (/100x|zoom|camera|pro mode|shutter|iso|focus|firework|lens|photo|optics/.test(t)) tags.push("PRO OPTICS");
  if (/snapdragon|processor|speed|cpu/.test(t)) tags.push("BENCHMARK LAB");
  if (/ai|llm|agent|claude|gemini|gpt/.test(t)) tags.push("AI SYSTEMS");
  if (/docker|postgres|sql|git|react|api|code|architecture|modular/.test(t)) tags.push("ENGINEERING");
  if (/battery|charg|watt|thermal/.test(t)) tags.push("POWER LAB");
  if (tags.length === 0) tags.push("TECH BRIEF", "DEEP DIVE");
  return tags.slice(0, 2);
}

function resolveDomainVisuals(projectRoot, jobId, episodeText, sceneText, sceneType, assetsOutDir, id) {
  const all = `${episodeText} ${sceneText}`.toLowerCase();
  const picked = [];

  // 1. First prefer any job-staged Gemini generated images inside public/jobs/<jobId>/
  const jobDir = path.join(projectRoot, "public", "jobs", String(jobId));
  for (const name of ["hero_object.png", "hero_object.jpg", "detail_visual.png", "detail_visual.jpg", "compare_visual.png"]) {
    const p = path.join(jobDir, name);
    if (fs.existsSync(p)) {
      const staged = stageFile(p, assetsOutDir, `${id}-${name}`);
      if (staged) picked.push({ kind: name.includes("detail") ? "detail" : "hero", src: staged });
    }
  }
  if (picked.length > 0) return picked;

  const stageStock = (srcName, alias) => {
    const p = [path.join(STOCK_DIR, srcName), path.join(STYLES_9X16_DIR, srcName)].find((x) =>
      fs.existsSync(x)
    );
    if (!p) return null;
    return stageFile(p, assetsOutDir, `${id}-${alias || srcName}`);
  };

  // 2. Fireworks / night camera mode
  if (/firework|night photo|light trail|shutter|iso|blurry/.test(all)) {
    const crisp = stageStock("fireworks_crisp.jpg", "crisp.jpg");
    const blurry = stageStock("fireworks_blurry.jpg", "blurry.jpg");
    const phone = stageStock("galaxy_phone_hero.jpg", "phone.jpg");
    if (sceneType === "cta_outro" && phone) picked.push({ kind: "hero", src: phone });
    if (crisp) picked.push({ kind: "crisp", src: crisp });
    if (blurry) picked.push({ kind: "blurry", src: blurry });
    return picked;
  }

  // 3. Smartphones / Galaxy Ultra / Zoom / Processor speed
  if (/samsung|galaxy|s2[0-9]|iphone|phone|ultra|zoom|mobile|camera/.test(all)) {
    const phone = stageStock("galaxy_phone_hero.jpg", "phone.jpg");
    if (phone) picked.push({ kind: "hero", src: phone });
    // Extract B-roll stills for smartphone / processor / zoom scenes
    if (/snapdragon|chip|processor|speed|cpu/.test(all)) {
      const chipOut = path.join(assetsOutDir, `${id}-chip.jpg`);
      if (extractBrollStill("cpu_microchip_circuit_board_macro_horizontal_16x9.mp4", chipOut, 1.5)) {
        picked.push({ kind: "detail", src: `assets/${id}-chip.jpg` });
      }
    } else if (/100x|zoom|city|camera/.test(all)) {
      const crisp = stageStock("fireworks_crisp.jpg", "zoom-crisp.jpg");
      const blurry = stageStock("fireworks_blurry.jpg", "zoom-blurry.jpg");
      if (crisp) picked.push({ kind: "crisp", src: crisp });
      if (blurry) picked.push({ kind: "blurry", src: blurry });
    } else {
      const handOut = path.join(assetsOutDir, `${id}-phone-hand.jpg`);
      if (extractBrollStill("hands_scrolling_typing_on_smartphone_closeup_horizontal_16x9.mp4", handOut, 1.5)) {
        picked.push({ kind: "detail", src: `assets/${id}-phone-hand.jpg` });
      }
    }
    return picked;
  }

  // 4. Software / AI / Engineering 9x16 editorial plates & B-rolls
  const plateRules = [
    [/ai|agent|tool|loop/, "d09_macos_ide_indigo__02_ai_agent_tool_loop_9x16.png"],
    [/llm|context|prompt|token/, "d03_warm_editorial_paper__02_llm_context_anatomy_9x16.png"],
    [/docker|container|multistage/, "d06_cad_cyanotype_light__02_docker_multistage_cutaway_9x16.png"],
    [/postgres|sql|database|index/, "d07_emerald_quant_telemetry__02_postgres_index_explain_9x16.png"],
    [/git|rebase|diff|branch/, "d02_vercel_blueprint_cobalt__01_git_diff_refactor_9x16.png"],
    [/edge|architecture|modular|layer|dependenc/, "d02_vercel_blueprint_cobalt__02_edge_architecture_graph_9x16.png"],
    [/latency|speed|fast|performance/, "d01_braun_swiss_orange__03_latency_vernier_scale_9x16.png"],
    [/rest|grpc|api|compare|vs/, "d08_swiss_kinetic_limestone__03_rest_vs_grpc_split_9x16.png"],
  ];
  for (const [re, file] of plateRules) {
    if (re.test(all)) {
      const staged = stageStock(file, "plate.png");
      if (staged) {
        picked.push({ kind: "plate", src: staged });
        break;
      }
    }
  }
  if (picked.length === 0) {
    const devOut = path.join(assetsOutDir, `${id}-broll.jpg`);
    if (extractBrollStill("software_developer_coding_multi_monitor_desk_horizontal_16x9.mp4", devOut, 1.5)) {
      picked.push({ kind: "detail", src: `assets/${id}-broll.jpg` });
    }
  }
  return picked;
}

function isLikelyCode(text) {
  const s = String(text || "").trim();
  return (
    s.includes("\n") ||
    /[{};=<>]|=>|\b(const|let|var|function|import|export|return|def|class|SELECT|FROM|await)\b/.test(s)
  );
}

const EDITORIAL_FONTS_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@600;700;800;900&family=Montserrat:wght@700;800;900&family=Playfair+Display:ital,wght@1,700;1,800&display=swap');`;

function buildEditorialStyles() {
  return `
    ${EDITORIAL_FONTS_IMPORT}
    .ed-root-paper {
      background-color: #EFECE6;
      color: #111111;
    }
    .ed-root-brick {
      background-color: #C4161C;
      color: #FFFFFF;
    }
    .ed-paper-lines {
      position: absolute;
      inset: 0;
      background-image:
        repeating-linear-gradient(
          -14deg,
          rgba(17, 17, 17, 0.028) 0px,
          rgba(17, 17, 17, 0.028) 2px,
          transparent 2px,
          transparent 10px
        ),
        radial-gradient(rgba(17, 17, 17, 0.09) 1.6px, transparent 1.6px);
      background-size: 100% 100%, 16px 16px;
      pointer-events: none;
    }
    .ed-paper-vignette {
      position: absolute;
      inset: 0;
      background:
        radial-gradient(circle at 12% 10%, rgba(140, 134, 122, 0.28) 0%, transparent 42%),
        radial-gradient(circle at 88% 82%, rgba(140, 134, 122, 0.22) 0%, transparent 45%),
        radial-gradient(ellipse at center, transparent 52%, rgba(20, 18, 15, 0.14) 100%);
      pointer-events: none;
    }
    .ed-brick-pattern {
      position: absolute;
      inset: 0;
      background-color: #C8191F;
      background-image:
        linear-gradient(335deg, rgba(110, 8, 12, 0.45) 23px, transparent 23px),
        linear-gradient(155deg, rgba(135, 12, 16, 0.45) 23px, transparent 23px),
        linear-gradient(335deg, rgba(110, 8, 12, 0.45) 23px, transparent 23px),
        linear-gradient(155deg, rgba(135, 12, 16, 0.45) 23px, transparent 23px);
      background-size: 92px 92px;
      background-position: 0px 4px, 6px 50px, 46px 50px, 52px 4px;
      pointer-events: none;
    }
    .ed-brick-vignette {
      position: absolute;
      inset: 0;
      background: radial-gradient(ellipse at center, transparent 40%, rgba(45, 2, 4, 0.55) 100%);
      pointer-events: none;
    }
    .ed-dust {
      position: absolute;
      width: 10px;
      height: 10px;
      background: rgba(255, 255, 255, 0.72);
      transform: rotate(28deg);
      pointer-events: none;
    }
    .ed-stage {
      position: absolute;
      left: 72px;
      top: 120px;
      width: 936px;
      height: 1180px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      z-index: 10;
    }
    .ed-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 18px;
    }
    .ed-tag {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 8px 18px;
      background: #111111;
      color: #FFFFFF;
      font-family: "Inter", sans-serif;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      border-radius: 4px;
      box-shadow: 4px 4px 0px #E11D24;
    }
    .ed-tag-light {
      background: #FFFFFF;
      color: #111111;
      box-shadow: 4px 4px 0px #111111;
    }
    .ed-counter {
      font-family: "Inter", sans-serif;
      font-size: 22px;
      font-weight: 900;
      letter-spacing: 0.06em;
      opacity: 0.65;
    }
    .ed-display {
      font-family: "Anton", "Montserrat", sans-serif;
      font-size: 116px;
      font-weight: 900;
      line-height: 0.94;
      letter-spacing: 0.01em;
      text-transform: uppercase;
    }
    .ed-display-red {
      color: #E11D24;
    }
    .ed-serif-italic {
      font-family: "Playfair Display", Georgia, serif;
      font-style: italic;
      font-weight: 800;
      font-size: 128px;
      line-height: 0.92;
      text-transform: lowercase;
      color: #E11D24;
      display: inline-block;
      margin: 4px 0;
    }
    .ed-sub {
      font-family: "Montserrat", "Inter", sans-serif;
      font-size: 40px;
      font-weight: 900;
      line-height: 1.15;
      text-transform: uppercase;
      letter-spacing: -0.02em;
    }
    .ed-sticker {
      position: relative;
      border: 10px solid #FFFFFF;
      border-radius: 18px;
      overflow: hidden;
      background: #111111;
      box-shadow: 0 22px 48px rgba(0, 0, 0, 0.34);
    }
    .ed-sticker img, .ed-sticker video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .ed-halftone img {
      filter: grayscale(1) contrast(1.42) brightness(1.06);
    }
    .ed-halftone::after {
      content: "";
      position: absolute;
      inset: 0;
      background-image: radial-gradient(rgba(0, 0, 0, 0.34) 1.5px, transparent 1.5px);
      background-size: 6px 6px;
      mix-blend-mode: multiply;
      pointer-events: none;
    }
  `;
}

function renderEditorialHeadline(rawHeading, isBrick, accentHex = "#E11D24") {
  const words = String(rawHeading || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) {
    return `<div class="ed-display">${esc(words[0])}</div>`;
  }
  const midIdx = words.length >= 3 ? 1 : words.length - 1;
  return words
    .map((w, i) => {
      if (i === midIdx && !isBrick) {
        return `<span class="ed-serif-italic" style="color:${accentHex};">${esc(w)}</span>`;
      }
      if (i === words.length - 1) {
        return `<span style="${isBrick ? "color:#111111;background:#FFFFFF;padding:0 14px;display:inline-block;" : `color:${accentHex};`}">${esc(w)}</span>`;
      }
      return `<span>${esc(w)}</span>`;
    })
    .join(" ");
}

function baseSceneHead(bg, accent, text) {
  return `
    #root {
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: ${bg};
      font-family: "Inter", sans-serif;
      color: ${text};
    }
    .hf-bg-photo {
      position: absolute;
      inset: 0;
      opacity: 0.28;
      filter: blur(10px) saturate(1.15);
    }
    .hf-bg-photo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .hf-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        180deg,
        rgba(5, 7, 14, 0.86) 0%,
        rgba(5, 7, 14, 0.42) 38%,
        rgba(5, 7, 14, 0.65) 72%,
        rgba(5, 7, 14, 0.94) 100%
      );
    }
    .hf-glow {
      position: absolute;
      left: 50%;
      top: 38%;
      width: 920px;
      height: 920px;
      margin-left: -460px;
      margin-top: -460px;
      border-radius: 50%;
      background: radial-gradient(circle, ${accent}2e 0%, ${accent}10 45%, transparent 72%);
    }
    .hf-glow-bottom {
      position: absolute;
      left: 50%;
      bottom: -240px;
      width: 900px;
      height: 520px;
      margin-left: -450px;
      border-radius: 50%;
      background: radial-gradient(circle, ${accent}22 0%, transparent 70%);
    }
    .hf-grid {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(${accent}0d 1px, transparent 1px),
        linear-gradient(90deg, ${accent}0d 1px, transparent 1px);
      background-size: 56px 56px;
    }
    /* Full-Height Reel Stage: y=140..1240, x=90..910 (820px wide) */
    .hf-safe {
      position: absolute;
      left: 90px;
      top: 140px;
      width: 820px;
      height: 1100px;
      z-index: 10;
      display: flex;
      flex-direction: column;
    }
    .hf-progress-wrap {
      width: 100%;
      height: 6px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      overflow: hidden;
      margin-bottom: 18px;
    }
    .hf-progress-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, ${accent}, #ffd166);
      box-shadow: 0 0 18px ${accent};
    }
    .hf-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 22px;
    }
    .hf-pill {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 10px 20px;
      border-radius: 999px;
      background: rgba(10, 16, 32, 0.86);
      border: 1.5px solid ${accent}88;
      backdrop-filter: blur(12px);
      font-family: "JetBrains Mono", monospace;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: ${accent};
    }
    .hf-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: ${accent};
      box-shadow: 0 0 12px ${accent};
    }
    .hf-step-num {
      padding: 10px 18px;
      border-radius: 999px;
      background: rgba(10, 16, 32, 0.86);
      border: 1px solid rgba(255, 255, 255, 0.16);
      font-family: "JetBrains Mono", monospace;
      font-size: 22px;
      font-weight: 700;
      color: #cbd5e1;
    }
    .hf-h1 {
      font-family: "Montserrat", "Inter", sans-serif;
      font-size: 56px;
      font-weight: 900;
      line-height: 1.05;
      letter-spacing: -0.03em;
      color: #ffffff;
      margin-bottom: 20px;
      text-shadow: 0 8px 28px rgba(0, 0, 0, 0.7);
    }
    .hf-photo-stage {
      position: relative;
      width: 100%;
      border-radius: 28px;
      overflow: hidden;
      border: 2px solid ${accent}55;
      box-shadow: 0 28px 70px rgba(0, 0, 0, 0.75), 0 0 42px ${accent}24;
      background: #080d1a;
    }
    .hf-photo-stage img, .hf-photo-stage video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 24%;
      display: block;
    }
    .hf-sheen {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 30%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.16), transparent);
      transform: skewX(-20deg);
      pointer-events: none;
    }
    .hf-spark {
      position: absolute;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #ffd166;
      box-shadow: 0 0 14px 3px rgba(255, 209, 102, 0.85);
      pointer-events: none;
      z-index: 6;
    }
    /* Bottom ambient studio waveform deck (y: 1475..1560) grounds the lower frame cleanly */
    .hf-bottom-deck {
      position: absolute;
      left: 90px;
      width: 820px;
      top: 1485px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 24px;
      border-radius: 20px;
      background: rgba(10, 16, 32, 0.56);
      border: 1px solid rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(12px);
      z-index: 8;
    }
    .hf-eq {
      display: flex;
      align-items: flex-end;
      gap: 6px;
      height: 28px;
    }
    .hf-eq-bar {
      width: 5px;
      border-radius: 99px;
      background: ${accent};
      opacity: 0.8;
    }
  `;
}

function buildDeviceShowcase(titleText, accent, iconKind, heroImg, id, allowVsCard = true) {
  const isPhoneComparison = allowVsCard && /vs|s2[0-9]|iphone|ultra/i.test(titleText);
  if (isPhoneComparison) {
    const models = titleText.match(/(S\d+\s*Ultra|iPhone\s*\d+(?:\s*Pro)?(?:\s*Max)?|Pixel\s*\d+(?:\s*Pro)?|Find\s*X\d+)/gi) || [];
    const leftName = esc(models[0] || "OLD FLAGSHIP");
    const rightName = esc(models[1] || "NEW ULTRA");
    return `
      <div id="${id}-stage" class="hf-photo-stage clip" data-start="0" data-duration="10" style="height:490px;display:flex;align-items:center;justify-content:space-around;padding:28px 24px;background:linear-gradient(155deg,rgba(20,29,48,0.95),rgba(6,10,20,0.98));">
        ${heroImg ? `<img src="${heroImg}" style="position:absolute;inset:0;opacity:0.25;object-fit:cover;" alt="" />` : ""}
        <div id="${id}-dev-l" style="position:relative;z-index:2;width:210px;height:390px;border-radius:34px;padding:10px;background:linear-gradient(145deg,#334155,#0f172a);border:2px solid rgba(255,92,122,0.7);display:flex;flex-direction:column;justify-content:space-between;align-items:center;box-shadow:0 24px 50px rgba(0,0,0,0.75);">
          <div style="width:12px;height:12px;border-radius:50%;background:#020617;border:1px solid #475569;"></div>
          <div style="text-align:center;">
            <div style="margin-bottom:10px;">${renderTopicIcon("clock", "#ff5c7a", 44)}</div>
            <div style="font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:800;color:#ff8fa3;" data-layout-ignore="true">${leftName}</div>
            <div style="font-size:18px;color:#94a3b8;margin-top:6px;" data-layout-ignore="true">LEGACY GEN</div>
          </div>
          <div style="width:70px;height:5px;border-radius:99px;background:rgba(255,255,255,0.2);"></div>
        </div>
        <div style="position:relative;z-index:3;padding:12px 20px;border-radius:999px;background:rgba(5,7,14,0.92);border:2px solid #ffd166;font-family:'Montserrat',sans-serif;font-size:28px;font-weight:900;color:#ffd166;box-shadow:0 0 28px rgba(255,209,102,0.45);" data-layout-ignore="true">VS</div>
        <div id="${id}-dev-r" style="position:relative;z-index:2;width:225px;height:415px;border-radius:36px;padding:10px;background:linear-gradient(145deg,#38bdf8,#0f172a);border:2.5px solid ${accent};display:flex;flex-direction:column;justify-content:space-between;align-items:center;box-shadow:0 28px 65px rgba(0,0,0,0.85),0 0 40px ${accent}55;">
          <div style="width:12px;height:12px;border-radius:50%;background:#020617;border:1px solid ${accent};"></div>
          <div style="text-align:center;">
            <div style="margin-bottom:10px;">${renderTopicIcon(iconKind, accent, 52)}</div>
            <div style="font-family:'JetBrains Mono',monospace;font-size:21px;font-weight:900;color:#ffffff;" data-layout-ignore="true">${rightName}</div>
            <div style="font-size:18px;color:#34d399;font-weight:800;margin-top:6px;" data-layout-ignore="true">NEXT-GEN AI</div>
          </div>
          <div style="width:76px;height:5px;border-radius:99px;background:${accent};"></div>
        </div>
      </div>`;
  }
  return `
    <div id="${id}-stage" class="hf-photo-stage clip" data-start="0" data-duration="10" style="height:460px;display:flex;align-items:center;justify-content:center;background:linear-gradient(155deg,rgba(20,29,48,0.94),rgba(6,10,20,0.98));">
      ${heroImg ? `<img src="${heroImg}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.9;" alt="" />` : `
        <div style="display:flex;flex-direction:column;align-items:center;gap:18px;">
          <div style="width:130px;height:130px;border-radius:32px;background:${accent}22;border:2px solid ${accent};display:flex;align-items:center;justify-content:center;box-shadow:0 0 48px ${accent}44;">
            ${renderTopicIcon(iconKind, accent, 68)}
          </div>
        </div>
      `}
      <div id="${id}-sheen" class="hf-sheen" style="left:-40%;"></div>
    </div>`;
}

function buildEqTweens(id, dur) {
  const steps = Math.max(4, Math.min(20, Math.round(dur / 0.3)));
  const out = [];
  for (let s = 0; s < steps; s++) {
    const t = Number((s * (dur / steps)).toFixed(2));
    for (let b = 0; b < 9; b++) {
      const targetScale = (0.4 + 0.8 * Math.abs(Math.sin(s * 0.9 + b * 1.15))).toFixed(2);
      out.push(`tl.to("#${id}-eq${b}", { scaleY: ${targetScale}, transformOrigin: "bottom", duration: 0.25, ease: "sine.inOut" }, ${t});`);
    }
  }
  return out.join("\n");
}

const THEME_PRESETS = {
  editorial_collage: {
    engine: "editorial_collage",
    style: "editorial_collage",
    background: "#EFECE6",
    brickBg: "#C4161C",
    accent: "#E11D24",
    text: "#111111",
    captionBg: "#111111",
    captionText: "#FFFFFF",
    captionHighlight: "#FF2A2A",
    captionRadius: "8px",
  },
  kinetic_magazine: {
    engine: "kinetic_magazine",
    style: "kinetic_magazine",
    background: "#0B0D12",
    brickBg: "#141824",
    accent: "#F59E0B",
    text: "#FAFAFA",
    captionBg: "rgba(11,13,18,0.88)",
    captionText: "#FFFFFF",
    captionHighlight: "#F59E0B",
    captionRadius: "999px",
  },
  swiss_poster: {
    engine: "swiss_poster",
    style: "swiss_poster",
    background: "#F5F2EB",
    brickBg: "#0A1931",
    accent: "#FF4D00",
    text: "#0D0D0D",
    captionBg: "#0D0D0D",
    captionText: "#F5F2EB",
    captionHighlight: "#FF4D00",
    captionRadius: "2px",
  },
  split_versus: {
    engine: "split_versus",
    style: "split_versus",
    background: "#111318",
    brickBg: "#064E3B",
    accent: "#10B981",
    text: "#F8FAFC",
    captionBg: "#090B0E",
    captionText: "#FFFFFF",
    captionHighlight: "#10B981",
    captionRadius: "6px",
  },
  swiss_blueprint: {
    engine: "swiss_poster",
    style: "swiss_blueprint",
    background: "#0A1931",
    brickBg: "#1D4ED8",
    accent: "#38BDF8",
    text: "#F8FAFC",
    captionBg: "#FFFFFF",
    captionText: "#0A1931",
    captionHighlight: "#FF4D00",
    captionRadius: "2px",
  },
  cyber_hud: {
    engine: "split_versus",
    style: "cyber_hud",
    background: "#0A1210",
    brickBg: "#047857",
    accent: "#22FF88",
    text: "#ECFDF5",
    captionBg: "#06110D",
    captionText: "#ECFDF5",
    captionHighlight: "#22FF88",
    captionRadius: "4px",
  },
  kinetic_noir: {
    engine: "kinetic_magazine",
    style: "kinetic_noir",
    background: "#09090B",
    brickBg: "#18181B",
    accent: "#FBBF24",
    text: "#FAFAFA",
    captionBg: "rgba(9,9,11,0.92)",
    captionText: "#FAFAFA",
    captionHighlight: "#FBBF24",
    captionRadius: "6px",
  },
  gradient_pop: {
    engine: "editorial_collage",
    style: "gradient_pop",
    background: "#F5F3FF",
    brickBg: "#6D28D9",
    accent: "#7C3AED",
    text: "#140B2E",
    captionBg: "#140B2E",
    captionText: "#FFFFFF",
    captionHighlight: "#A78BFA",
    captionRadius: "999px",
  },
  dark_tech: {
    engine: "kinetic_magazine",
    style: "dark_tech",
    background: "#070B14",
    brickBg: "#0F172A",
    accent: "#38BDF8",
    text: "#F8FAFC",
    captionBg: "rgba(7,11,20,0.9)",
    captionText: "#F8FAFC",
    captionHighlight: "#38BDF8",
    captionRadius: "8px",
  },
};

function resolveEpisodeTheme(payload) {
  const raw = payload?.theme || {};
  const coreStyles = ["editorial_collage", "kinetic_magazine", "swiss_poster", "split_versus"];
  let style = String(raw.style || "").trim().toLowerCase();
  if (!style || style === "auto" || !THEME_PRESETS[style]) {
    const seedStr = String(payload?.episode_id || payload?.job_id || payload?.title || "1");
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    style = coreStyles[hash % coreStyles.length];
  }
  const preset = THEME_PRESETS[style];
  const rawAccent = String(raw.accent || "");
  const accent = /^#[0-9a-f]{6}$/i.test(rawAccent) ? rawAccent : preset.accent;
  return {
    ...preset,
    accent,
    captionHighlight: preset.captionHighlight,
  };
}

function buildKineticMagazineScene({ id, dur, idx, totalScenes, theme, scene, p, heading, subheading, badge, counter, imgSrc, explicitVid, extraSfx }) {
  const accent = theme.accent || "#F59E0B";
  const bg = theme.background || "#0B0D12";
  const itemsList = Array.isArray(p.items) ? p.items : Array.isArray(p.cards) ? p.cards : null;
  const isComparison = scene.scene_type === "comparison" || (p.left && p.right);
  const steps = scene.scene_type === "code_highlight" && String(p.code || "").includes(">")
    ? String(p.code).split(">").map((s) => s.trim()).filter(Boolean)
    : [];

  let centerHtml = "";
  let anim = "";

  if (scene.scene_type === "stat_callout") {
    const statVal = esc(p.stat || p.metric || "100%");
    const statLabel = esc(p.label || subheading || "");
    centerHtml = `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:24px;">
        <div id="${id}-stat" style="font-family:'Anton',sans-serif;font-size:210px;line-height:0.86;color:${accent};letter-spacing:-0.02em;text-shadow:0 20px 60px rgba(0,0,0,0.65);">${statVal}</div>
        ${statLabel ? `<div id="${id}-sub" style="font-family:'Playfair Display',Georgia,serif;font-style:italic;font-size:48px;font-weight:800;color:#FFFFFF;line-height:1.15;">${statLabel}</div>` : ""}
      </div>
    `;
    anim += `tl.fromTo("#${id}-stat", { y: 40, scale: 0.9, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.55, ease: "expo.out" }, 0.08);`;
  } else if (isComparison) {
    const left = p.left || { label: "Before", points: [] };
    const right = p.right || { label: "After", points: [] };
    centerHtml = `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:22px;">
        <div id="${id}-l" style="padding:28px 32px;border-radius:20px;background:rgba(255,255,255,0.08);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,0.16);">
          <div style="font-family:'Inter',sans-serif;font-size:20px;font-weight:800;letter-spacing:0.1em;color:#94A3B8;margin-bottom:10px;">${esc(left.label)}</div>
          ${(left.points || []).slice(0, 2).map((pt) => `<div style="font-size:28px;font-weight:700;color:#E2E8F0;margin-top:6px;">✕ ${esc(pt)}</div>`).join("")}
        </div>
        <div id="${id}-r" style="padding:30px 32px;border-radius:20px;background:rgba(15,23,42,0.78);backdrop-filter:blur(18px);border:2px solid ${accent};box-shadow:0 24px 60px rgba(0,0,0,0.5);">
          <div style="font-family:'Inter',sans-serif;font-size:20px;font-weight:800;letter-spacing:0.1em;color:${accent};margin-bottom:10px;">${esc(right.label)}</div>
          ${(right.points || []).slice(0, 2).map((pt) => `<div style="font-size:30px;font-weight:800;color:#FFFFFF;margin-top:6px;">✓ ${esc(pt)}</div>`).join("")}
        </div>
      </div>
    `;
    anim += `tl.fromTo("#${id}-l", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, 0.08);
      tl.fromTo("#${id}-r", { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "back.out(1.3)" }, 0.2);`;
  } else if (steps.length >= 2) {
    centerHtml = `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:18px;">
        ${steps.slice(0, 4).map((st, si) => `
          <div id="${id}-step-${si}" style="padding:24px 28px;border-radius:18px;background:rgba(255,255,255,0.09);backdrop-filter:blur(16px);border-left:6px solid ${accent};display:flex;align-items:center;justify-content:space-between;">
            <span style="font-family:'Montserrat',sans-serif;font-size:34px;font-weight:900;color:#FFFFFF;">${esc(st)}</span>
            <span style="font-family:'JetBrains Mono',monospace;font-size:22px;color:${accent};">0${si + 1}</span>
          </div>
        `).join("")}
      </div>
    `;
    steps.slice(0, 4).forEach((_, si) => {
      anim += `tl.fromTo("#${id}-step-${si}", { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${(0.1 + si * 0.14).toFixed(2)});`;
    });
  } else if (itemsList && itemsList.length > 0) {
    centerHtml = `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:18px;padding-bottom:24px;">
        ${itemsList.slice(0, 3).map((item, ii) => `
          <div id="${id}-item-${ii}" style="padding:24px 28px;border-radius:18px;background:rgba(12,15,24,0.78);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,0.18);display:flex;align-items:center;gap:20px;">
            <div style="width:52px;height:52px;border-radius:14px;background:${accent};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              ${renderTopicIcon(item.icon || "sparkles", "#0B0D12", 28)}
            </div>
            <div>
              <div style="font-family:'Montserrat',sans-serif;font-size:32px;font-weight:900;color:#FFFFFF;">${esc(item.title || item.label || "")}</div>
              ${item.subtitle || item.description ? `<div style="font-size:23px;color:#CBD5E1;margin-top:4px;">${esc(item.subtitle || item.description)}</div>` : ""}
            </div>
          </div>
        `).join("")}
      </div>
    `;
    itemsList.slice(0, 3).forEach((_, ii) => {
      anim += `tl.fromTo("#${id}-item-${ii}", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: "power3.out" }, ${(0.12 + ii * 0.14).toFixed(2)});`;
    });
  } else {
    centerHtml = `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:20px;padding-bottom:40px;">
        ${subheading ? `<div id="${id}-sub" style="font-family:'Playfair Display',Georgia,serif;font-style:italic;font-size:44px;font-weight:700;color:${accent};line-height:1.2;">${subheading}</div>` : ""}
        ${scene.scene_type === "cta_outro" ? `<div id="${id}-cta" style="display:inline-flex;align-self:flex-start;align-items:center;gap:14px;padding:18px 34px;border-radius:999px;background:${accent};color:#0B0D12;font-family:'Montserrat',sans-serif;font-size:30px;font-weight:900;">${renderTopicIcon("youtube", "#0B0D12", 30)}<span>${esc(p.handle || "SUBSCRIBE NOW")}</span></div>` : ""}
      </div>
    `;
    if (scene.scene_type === "cta_outro") {
      anim += `tl.fromTo("#${id}-cta", { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.6)" }, 0.2);`;
    }
  }

  return {
    extraSfx,
    html: `<template>
  <style>${EDITORIAL_FONTS_IMPORT}${baseSceneHead(bg, accent, "#FFFFFF")}</style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920" style="background:${bg};">
    ${explicitVid ? `<video id="${id}-bgvid" src="${explicitVid}" class="clip" data-start="0" data-duration="${dur}" muted style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.65;"></video>` : imgSrc ? `<div id="${id}-bgimg" style="position:absolute;inset:0;"><img src="${imgSrc}" style="width:100%;height:100%;object-fit:cover;opacity:0.58;" alt="" /></div>` : ""}
    <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,10,16,0.72) 0%,rgba(8,10,16,0.35) 38%,rgba(8,10,16,0.92) 82%,rgba(8,10,16,0.98) 100%);pointer-events:none;"></div>
    <div style="position:absolute;left:72px;top:120px;width:936px;height:1180px;display:flex;flex-direction:column;justify-content:space-between;z-index:5;">
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:22px;">
          <div style="padding:8px 18px;border-radius:999px;background:${accent};color:#0B0D12;font-family:'Inter',sans-serif;font-size:20px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;">${badge}</div>
          <div style="font-family:'JetBrains Mono',monospace;font-size:22px;font-weight:700;color:rgba(255,255,255,0.7);">${counter}</div>
        </div>
        <div id="${id}-head" style="font-family:'Montserrat',sans-serif;font-size:82px;font-weight:900;line-height:0.98;letter-spacing:-0.03em;color:#FFFFFF;text-shadow:0 12px 36px rgba(0,0,0,0.65);">${heading}</div>
      </div>
      ${centerHtml}
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${imgSrc && !explicitVid ? `tl.fromTo("#${id}-bgimg", { scale: 1.0 }, { scale: 1.09, duration: ${dur}, ease: "none" }, 0);` : ""}
    tl.fromTo("#${id}-head", { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out" }, 0.04);
    ${anim}
    window.__timelines = window.__timelines || {};
    window.__timelines["${id}"] = tl;
    tl.seek(0);
  </script>
</template>`,
  };
}

function buildSwissPosterScene({ id, dur, idx, totalScenes, theme, scene, p, heading, subheading, badge, counter, imgSrc, extraSfx }) {
  const isDarkSwiss = theme.style === "swiss_blueprint";
  const bg = isDarkSwiss ? "#0A1931" : "#F5F2EB";
  const ink = isDarkSwiss ? "#F8FAFC" : "#0D0D0D";
  const accent = theme.accent || "#FF4D00";
  const itemsList = Array.isArray(p.items) ? p.items : Array.isArray(p.cards) ? p.cards : null;
  const isComparison = scene.scene_type === "comparison" || (p.left && p.right);
  const steps = scene.scene_type === "code_highlight" && String(p.code || "").includes(">")
    ? String(p.code).split(">").map((s) => s.trim()).filter(Boolean)
    : [];

  let body = "";
  let anim = "";

  if (scene.scene_type === "stat_callout") {
    body = `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;border-top:4px solid ${ink};border-bottom:4px solid ${ink};padding:36px 0;">
        <div style="font-family:'JetBrains Mono',monospace;font-size:24px;font-weight:800;color:${accent};letter-spacing:0.12em;">METRIC // 0${idx + 1}</div>
        <div id="${id}-stat" style="font-family:'Anton',sans-serif;font-size:220px;line-height:0.88;color:${ink};margin:12px 0;">${esc(p.stat || p.metric || "100%")}</div>
        <div style="font-family:'Inter',sans-serif;font-size:36px;font-weight:800;color:${accent};text-transform:uppercase;">${esc(p.label || subheading || "")}</div>
      </div>
    `;
    anim += `tl.fromTo("#${id}-stat", { x: -36, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: "power4.out" }, 0.08);`;
  } else if (isComparison) {
    const left = p.left || { label: "Before", points: [] };
    const right = p.right || { label: "After", points: [] };
    body = `
      <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:0;border:4px solid ${ink};margin:24px 0;">
        <div id="${id}-l" style="padding:30px;border-right:4px solid ${ink};background:${isDarkSwiss ? "rgba(255,255,255,0.04)" : "#FFFFFF"};">
          <div style="font-family:'Anton',sans-serif;font-size:44px;color:${ink};margin-bottom:20px;">${esc(left.label)}</div>
          ${(left.points || []).slice(0, 3).map((pt) => `<div style="font-size:26px;font-weight:700;padding:14px 0;border-top:2px solid ${ink}22;">✕ ${esc(pt)}</div>`).join("")}
        </div>
        <div id="${id}-r" style="padding:30px;background:${accent};color:#FFFFFF;">
          <div style="font-family:'Anton',sans-serif;font-size:44px;margin-bottom:20px;">${esc(right.label)}</div>
          ${(right.points || []).slice(0, 3).map((pt) => `<div style="font-size:26px;font-weight:700;padding:14px 0;border-top:2px solid rgba(255,255,255,0.3);">✓ ${esc(pt)}</div>`).join("")}
        </div>
      </div>
    `;
    anim += `tl.fromTo("#${id}-l", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, 0.08);
      tl.fromTo("#${id}-r", { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, 0.16);`;
  } else if (steps.length >= 2) {
    body = `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;">
        ${steps.slice(0, 4).map((st, si) => `
          <div id="${id}-step-${si}" style="display:flex;align-items:baseline;gap:24px;padding:24px 0;border-top:3px solid ${ink};${si === steps.length - 1 ? `border-bottom:3px solid ${ink};` : ""}">
            <span style="font-family:'Anton',sans-serif;font-size:52px;color:${accent};">0${si + 1}</span>
            <span style="font-family:'Inter',sans-serif;font-size:40px;font-weight:900;color:${ink};text-transform:uppercase;">${esc(st)}</span>
          </div>
        `).join("")}
      </div>
    `;
    steps.slice(0, 4).forEach((_, si) => {
      anim += `tl.fromTo("#${id}-step-${si}", { x: 30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${(0.1 + si * 0.13).toFixed(2)});`;
    });
  } else if (itemsList && itemsList.length > 0) {
    body = `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;">
        ${itemsList.slice(0, 3).map((item, ii) => `
          <div id="${id}-item-${ii}" style="display:grid;grid-template-columns:110px 1fr;gap:20px;padding:26px 0;border-top:3px solid ${ink};${ii === itemsList.length - 1 ? `border-bottom:3px solid ${ink};` : ""}">
            <div style="font-family:'Anton',sans-serif;font-size:64px;line-height:0.9;color:${accent};">0${ii + 1}</div>
            <div>
              <div style="font-family:'Inter',sans-serif;font-size:36px;font-weight:900;color:${ink};text-transform:uppercase;">${esc(item.title || item.label || "")}</div>
              ${item.subtitle || item.description ? `<div style="font-size:24px;font-weight:600;color:${ink};opacity:0.78;margin-top:6px;">${esc(item.subtitle || item.description)}</div>` : ""}
            </div>
          </div>
        `).join("")}
      </div>
    `;
    itemsList.slice(0, 3).forEach((_, ii) => {
      anim += `tl.fromTo("#${id}-item-${ii}", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: "power3.out" }, ${(0.1 + ii * 0.14).toFixed(2)});`;
    });
  } else {
    body = `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:24px;">
        ${imgSrc ? `<div id="${id}-img" style="height:500px;border:4px solid ${ink};overflow:hidden;"><img src="${imgSrc}" style="width:100%;height:100%;object-fit:cover;" alt="" /></div>` : ""}
        ${subheading ? `<div style="font-family:'Inter',sans-serif;font-size:38px;font-weight:900;color:${accent};text-transform:uppercase;line-height:1.15;">${subheading}</div>` : ""}
      </div>
    `;
    if (imgSrc) anim += `tl.fromTo("#${id}-img", { scale: 0.95, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "power3.out" }, 0.1);`;
  }

  return {
    extraSfx,
    html: `<template>
  <style>${EDITORIAL_FONTS_IMPORT}${baseSceneHead(bg, accent, ink)}</style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920" style="background:${bg};">
    <div style="position:absolute;inset:0;background-image:linear-gradient(${ink}14 1px,transparent 1px),linear-gradient(90deg,${ink}14 1px,transparent 1px);background-size:72px 72px;pointer-events:none;"></div>
    <div style="position:absolute;right:-30px;top:60px;font-family:'Anton',sans-serif;font-size:360px;line-height:0.8;color:${ink}0D;pointer-events:none;">0${idx + 1}</div>
    <div style="position:absolute;left:72px;top:120px;width:936px;height:1180px;display:flex;flex-direction:column;justify-content:space-between;z-index:5;">
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:16px;border-bottom:4px solid ${ink};margin-bottom:22px;">
          <span style="font-family:'JetBrains Mono',monospace;font-size:22px;font-weight:800;color:${accent};letter-spacing:0.1em;text-transform:uppercase;">■ ${badge}</span>
          <span style="font-family:'JetBrains Mono',monospace;font-size:22px;font-weight:800;color:${ink};">${counter}</span>
        </div>
        <div id="${id}-head" style="font-family:'Anton',sans-serif;font-size:96px;line-height:0.94;color:${ink};text-transform:uppercase;">${heading}</div>
      </div>
      ${body}
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#${id}-head", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power4.out" }, 0.04);
    ${anim}
    window.__timelines = window.__timelines || {};
    window.__timelines["${id}"] = tl;
    tl.seek(0);
  </script>
</template>`,
  };
}

function buildSplitVersusScene({ id, dur, idx, totalScenes, theme, scene, p, heading, subheading, badge, counter, imgSrc, extraSfx }) {
  const topBg = theme.background || "#111318";
  const botBg = theme.brickBg || "#064E3B";
  const accent = theme.accent || "#10B981";
  const itemsList = Array.isArray(p.items) ? p.items : Array.isArray(p.cards) ? p.cards : null;
  const isComparison = scene.scene_type === "comparison" || (p.left && p.right);

  let topInner = `<div style="font-family:'Anton',sans-serif;font-size:88px;line-height:0.95;color:#FFFFFF;text-transform:uppercase;">${heading}</div>`;
  let botInner = subheading
    ? `<div style="font-family:'Montserrat',sans-serif;font-size:40px;font-weight:900;color:#FFFFFF;line-height:1.2;">${subheading}</div>`
    : `<div style="font-family:'Anton',sans-serif;font-size:120px;color:${accent};">0${idx + 1}</div>`;
  let anim = "";

  if (isComparison) {
    const left = p.left || { label: "Before", points: [] };
    const right = p.right || { label: "After", points: [] };
    topInner = `
      <div style="font-family:'JetBrains Mono',monospace;font-size:24px;font-weight:800;color:#FB7185;margin-bottom:12px;">✕ ${esc(left.label)}</div>
      ${(left.points || []).slice(0, 2).map((pt) => `<div style="font-size:34px;font-weight:800;color:#E2E8F0;margin-top:10px;">• ${esc(pt)}</div>`).join("")}
    `;
    botInner = `
      <div style="font-family:'JetBrains Mono',monospace;font-size:24px;font-weight:800;color:${accent};margin-bottom:12px;">✓ ${esc(right.label)}</div>
      ${(right.points || []).slice(0, 2).map((pt) => `<div style="font-size:36px;font-weight:900;color:#FFFFFF;margin-top:10px;">• ${esc(pt)}</div>`).join("")}
    `;
  } else if (itemsList && itemsList.length > 0) {
    botInner = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        ${itemsList.slice(0, 3).map((item, ii) => `
          <div id="${id}-item-${ii}" style="padding:20px 24px;border-radius:14px;background:rgba(0,0,0,0.35);border:1.5px solid ${accent}66;display:flex;align-items:center;justify-content:space-between;">
            <div>
              <div style="font-family:'Anton',sans-serif;font-size:38px;color:#FFFFFF;">${esc(item.title || item.label || "")}</div>
              ${item.subtitle ? `<div style="font-size:22px;color:#E2E8F0;">${esc(item.subtitle)}</div>` : ""}
            </div>
            <div style="font-family:'Anton',sans-serif;font-size:38px;color:${accent};">0${ii + 1}</div>
          </div>
        `).join("")}
      </div>
    `;
    itemsList.slice(0, 3).forEach((_, ii) => {
      anim += `tl.fromTo("#${id}-item-${ii}", { x: 30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${(0.12 + ii * 0.14).toFixed(2)});`;
    });
  } else if (scene.scene_type === "stat_callout") {
    botInner = `
      <div id="${id}-stat" style="font-family:'Anton',sans-serif;font-size:190px;line-height:0.88;color:${accent};">${esc(p.stat || p.metric || "100%")}</div>
      <div style="font-family:'Montserrat',sans-serif;font-size:34px;font-weight:800;color:#FFFFFF;margin-top:12px;">${esc(p.label || subheading || "")}</div>
    `;
    anim += `tl.fromTo("#${id}-stat", { scale: 0.88, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.5)" }, 0.12);`;
  }

  return {
    extraSfx,
    html: `<template>
  <style>${EDITORIAL_FONTS_IMPORT}${baseSceneHead(topBg, accent, "#FFFFFF")}</style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920">
    <div id="${id}-top" style="position:absolute;left:0;right:0;top:0;height:860px;background:${topBg};padding:120px 72px 60px;display:flex;flex-direction:column;justify-content:space-between;">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="padding:8px 18px;border-radius:6px;background:${accent};color:#090B0E;font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:900;">${badge}</span>
        <span style="font-family:'JetBrains Mono',monospace;font-size:22px;color:#94A3B8;">${counter}</span>
      </div>
      <div style="margin:auto 0;">${topInner}</div>
    </div>
    <div id="${id}-bot" style="position:absolute;left:0;right:0;top:860px;bottom:0;background:${botBg};padding:64px 72px 620px;display:flex;flex-direction:column;justify-content:center;">
      ${botInner}
    </div>
    <div id="${id}-line" style="position:absolute;left:0;right:0;top:856px;height:8px;background:${accent};box-shadow:0 0 28px ${accent};z-index:10;"></div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#${id}-top", { y: -40, opacity: 0.6 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, 0);
    tl.fromTo("#${id}-bot", { y: 40, opacity: 0.6 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, 0.06);
    ${anim}
    window.__timelines = window.__timelines || {};
    window.__timelines["${id}"] = tl;
    tl.seek(0);
  </script>
</template>`,
  };
}

function buildSceneHtml(scene, idx, totalScenes, theme, stagedMedia, fallbackMedia, episodeTitle) {
  const id = `scene-${scene.scene_number || idx + 1}`;
  const dur = Math.max(
    0.5,
    (scene.narration_segment.end_ms - scene.narration_segment.start_ms) / 1000
  );
  const bg = theme?.background || "#05070e";
  const accent = theme?.accent || "#00d4ff";
  const text = theme?.text || "#f8fafc";
  const p = scene.props || {};
  const heading = esc(p.heading || p.title || "");
  const subheading = esc(p.subheading || "");
  const verdict = esc(p.verdict || "");
  const contextAll = `${episodeTitle || ""} ${heading} ${subheading} ${JSON.stringify(p)}`.toLowerCase();
  const tags = extractBrandTags(contextAll);
  const badge = esc(p.badge || tags[0] || `STEP ${String(idx + 1).padStart(2, "0")}`);
  const iconKind = p.icon || inferIcon(contextAll, scene.scene_type);
  const counter = `${String(idx + 1).padStart(2, "0")} / ${String(totalScenes).padStart(2, "0")}`;
  const progressPct = Math.round(((idx + 1) / Math.max(1, totalScenes)) * 100);

  const explicitImg = stagedMedia.find((m) => m.type === "image")?.src || null;
  const explicitVid =
    stagedMedia.find((m) => m.type === "video" || m.type === "hyperframes_clip")?.src || null;
  const crispFb = fallbackMedia.find((f) => f.kind === "crisp")?.src || null;
  const blurryFb = fallbackMedia.find((f) => f.kind === "blurry")?.src || null;
  const heroFb = fallbackMedia.find((f) => f.kind === "hero")?.src || null;
  const detailFb = fallbackMedia.find((f) => f.kind === "detail")?.src || null;
  const plateFb = fallbackMedia.find((f) => f.kind === "plate")?.src || null;
  const imgSrc = explicitImg || detailFb || crispFb || plateFb || heroFb;

  const extraSfx = [];
  let bodyHtml = "";
  let animScript = "";

  const engine = theme?.engine || "editorial_collage";
  if (engine === "kinetic_magazine") {
    return buildKineticMagazineScene({ id, dur, idx, totalScenes, theme, scene, p, heading, subheading, badge, counter, imgSrc, explicitVid, extraSfx });
  }
  if (engine === "swiss_poster") {
    return buildSwissPosterScene({ id, dur, idx, totalScenes, theme, scene, p, heading, subheading, badge, counter, imgSrc, extraSfx });
  }
  if (engine === "split_versus") {
    return buildSplitVersusScene({ id, dur, idx, totalScenes, theme, scene, p, heading, subheading, badge, counter, imgSrc, extraSfx });
  }

  // HIGH-CRAFT TEXTURED EDITORIAL ENGINE (editorial_collage)
  if (true) {
    const edAccent = theme?.accent || "#E11D24";
    const edBrickBg = theme?.brickBg || "#C4161C";
    const edPaperBg = theme?.background || "#EFECE6";
    const edInk = theme?.text || "#111111";
    const layoutVariant = String(scene.layout_variant || p.layout_variant || (idx % 3 === 1 ? "grid" : idx % 3 === 2 ? "timeline" : "stacked")).toLowerCase();
    const isBrick = layoutVariant === "spotlight" || idx % 3 === 1 || scene.scene_type === "stat_callout" || scene.scene_type === "cta_outro";
    const useHalftone = idx % 2 === 1;
    const tilt = idx % 2 === 0 ? "-1.4deg" : "1.4deg";
    const statVal = esc(p.stat || p.metric || p.value || "100%");
    const statLabel = esc(p.label || subheading || "");
    const statSublabel = esc(p.sublabel || "");
    const headlineHtml = renderEditorialHeadline(p.heading || p.title || "", isBrick, edAccent);
    const bgLayer = isBrick
      ? `<div class="ed-brick-pattern" style="background-color:${edBrickBg};"></div><div class="ed-brick-vignette"></div>
         <div class="ed-dust" id="${id}-d1" style="left:140px;top:240px;"></div>
         <div class="ed-dust" id="${id}-d2" style="left:890px;top:520px;width:14px;height:14px;"></div>
         <div class="ed-dust" id="${id}-d3" style="left:210px;top:1120px;width:8px;height:8px;"></div>`
      : `<div class="ed-paper-lines"></div><div class="ed-paper-vignette"></div>`;

    let centerBlock = "";
    const itemsList = Array.isArray(p.items) ? p.items : Array.isArray(p.cards) ? p.cards : null;
    const isComparison = scene.scene_type === "comparison" || scene.scene_type === "comparison_split" || (p.left && p.right);

    if (scene.scene_type === "code_highlight") {
      const rawCode = String(p.code || subheading || "");
      const capText = esc(p.caption || subheading || "");
      const steps = rawCode.includes(">") ? rawCode.split(">").map((s) => s.trim()).filter(Boolean) : [];
      const hasHardCodeSyntax = /[{};=]|=>|\b(const|let|var|function|import|export|return|def|class|SELECT|FROM|await)\b/.test(rawCode);
      if (!hasHardCodeSyntax && steps.length >= 2) {
        centerBlock = `
          <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:22px;">
            ${steps.slice(0, 4).map((st, si) => `
              <div id="${id}-step-${si}" style="padding:26px 30px;background:${si === steps.length - 1 ? edAccent : (isBrick ? "#111111" : "#FFFFFF")};color:${si === steps.length - 1 || isBrick ? "#FFFFFF" : edInk};border:5px solid #111111;box-shadow:10px 10px 0px ${isBrick ? "#FFFFFF" : "#111111"};transform:rotate(${si % 2 === 0 ? "-0.8deg" : "0.8deg"});display:flex;align-items:center;justify-content:space-between;gap:18px;">
                <div style="display:flex;align-items:center;gap:18px;">
                  <div style="width:56px;height:56px;border-radius:12px;background:${si === steps.length - 1 ? "#111111" : edAccent};color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-family:'Anton',sans-serif;font-size:32px;flex-shrink:0;">0${si + 1}</div>
                  <div style="font-family:'Anton',sans-serif;font-size:44px;letter-spacing:0.02em;text-transform:uppercase;">${esc(st)}</div>
                </div>
                ${si < steps.length - 1 ? `<div style="font-family:'Anton',sans-serif;font-size:36px;opacity:0.65;">→</div>` : `<div style="font-family:'Anton',sans-serif;font-size:32px;">✓</div>`}
              </div>
            `).join("")}
            ${capText ? `<div id="${id}-sub" class="ed-sub" style="margin-top:8px;text-align:center;color:${isBrick ? "#FFFFFF" : edAccent};">${capText}</div>` : ""}
          </div>
        `;
        steps.slice(0, 4).forEach((_, si) => {
          animScript += `tl.fromTo("#${id}-step-${si}", { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: "back.out(1.4)" }, ${(0.1 + si * 0.14).toFixed(2)});\n`;
        });
      } else {
        centerBlock = `
          <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:24px;">
            <div id="${id}-codebox" style="padding:34px 32px;background:#111111;color:#FFFFFF;border:6px solid #111111;box-shadow:14px 14px 0px ${edAccent};transform:rotate(-0.8deg);font-family:'JetBrains Mono',monospace;font-size:30px;line-height:1.5;white-space:pre-wrap;word-break:break-word;">${esc(rawCode)}</div>
            ${capText ? `<div id="${id}-sub" class="ed-sub" style="text-align:center;color:${isBrick ? "#FFFFFF" : edAccent};">${capText}</div>` : ""}
          </div>
        `;
        animScript += `tl.fromTo("#${id}-codebox", { y: 32, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.5, ease: "expo.out" }, 0.1);\n`;
      }
    } else if (scene.scene_type === "stat_callout") {
      centerBlock = `
        <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:28px;">
          <div id="${id}-stat" style="position:relative;padding:42px 36px;background:${isBrick ? "#111111" : "#FFFFFF"};color:${isBrick ? "#FFFFFF" : "#111111"};border:6px solid #111111;box-shadow:14px 14px 0px ${isBrick ? "#FFFFFF" : "#E11D24"};transform:rotate(-1deg);display:flex;align-items:center;justify-content:space-between;gap:24px;">
            <div>
              <div id="${id}-statnum" style="font-family:'Anton',sans-serif;font-size:168px;line-height:0.9;color:#E11D24;">${statVal}</div>
              ${statLabel ? `<div class="ed-sub" style="margin-top:16px;font-size:36px;">${statLabel}</div>` : ""}
              ${statSublabel ? `<div style="margin-top:10px;font-family:'Inter',sans-serif;font-size:26px;font-weight:700;opacity:0.75;">${statSublabel}</div>` : ""}
            </div>
            <svg width="210" height="210" viewBox="0 0 210 210" style="flex-shrink:0;">
              <circle cx="105" cy="105" r="84" fill="none" stroke="${isBrick ? "rgba(255,255,255,0.16)" : "rgba(17,17,17,0.12)"}" stroke-width="18" />
              <circle id="${id}-ring" cx="105" cy="105" r="84" fill="none" stroke="#E11D24" stroke-width="18" stroke-linecap="round" stroke-dasharray="528" stroke-dashoffset="528" transform="rotate(-90 105 105)" />
            </svg>
          </div>
          <div id="${id}-barwrap" style="padding:22px 26px;background:${isBrick ? "rgba(17,17,17,0.9)" : "#FFFFFF"};border:4px solid #111111;border-radius:10px;">
            <div style="display:flex;justify-content:space-between;font-family:'Inter',sans-serif;font-size:22px;font-weight:800;margin-bottom:12px;color:${isBrick ? "#FFFFFF" : "#111111"};">
              <span>PERFORMANCE INDEX</span><span style="color:#E11D24;">MAXED OUT</span>
            </div>
            <div style="height:22px;background:${isBrick ? "rgba(255,255,255,0.15)" : "#E5E0D8"};border-radius:999px;overflow:hidden;">
              <div id="${id}-barfill" style="height:100%;width:0%;background:linear-gradient(90deg,#E11D24,#FF6B4A);border-radius:999px;"></div>
            </div>
          </div>
        </div>
      `;
      animScript += `
        tl.fromTo("#${id}-stat", { y: 40, scale: 0.92, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.55, ease: "expo.out" }, 0.08);
        tl.to("#${id}-ring", { strokeDashoffset: 70, duration: 1.1, ease: "power3.out" }, 0.25);
        tl.to("#${id}-barfill", { width: "92%", duration: 1.0, ease: "power3.out" }, 0.3);
      `;
    } else if (isComparison) {
      const leftLabel = esc(p.left?.label || p.left_label || p.before_label || "BEFORE");
      const rightLabel = esc(p.right?.label || p.right_label || p.after_label || "AFTER");
      const leftPts = Array.isArray(p.left?.points) ? p.left.points : [];
      const rightPts = Array.isArray(p.right?.points) ? p.right.points : [];
      centerBlock = `
        <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:26px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:stretch;">
            <div id="${id}-left" style="padding:28px;background:#FFFFFF;color:#111111;border:5px solid #111111;box-shadow:10px 10px 0px #111111;transform:rotate(-1deg);display:flex;flex-direction:column;justify-content:space-between;gap:18px;">
              <div>
                <div style="display:inline-block;background:#111111;color:#FFFFFF;padding:8px 16px;font-family:'Anton',sans-serif;font-size:38px;letter-spacing:0.02em;margin-bottom:18px;">${leftLabel}</div>
                ${leftPts.map((pt) => `<div style="display:flex;align-items:flex-start;gap:10px;font-family:'Inter',sans-serif;font-size:26px;font-weight:700;line-height:1.25;margin-bottom:12px;"><span style="color:#E11D24;font-weight:900;">✕</span><span>${esc(pt)}</span></div>`).join("")}
              </div>
              <div>
                <div style="font-family:'Inter',sans-serif;font-size:18px;font-weight:800;opacity:0.65;margin-bottom:8px;">BASELINE</div>
                <div style="height:16px;background:#E5E0D8;border-radius:999px;overflow:hidden;">
                  <div id="${id}-lbar" style="height:100%;width:0%;background:#111111;border-radius:999px;"></div>
                </div>
              </div>
            </div>
            <div id="${id}-right" style="padding:28px;background:#111111;color:#FFFFFF;border:5px solid #FFFFFF;box-shadow:10px 10px 0px #E11D24;transform:rotate(1deg);display:flex;flex-direction:column;justify-content:space-between;gap:18px;">
              <div>
                <div style="display:inline-block;background:#E11D24;color:#FFFFFF;padding:8px 16px;font-family:'Anton',sans-serif;font-size:38px;letter-spacing:0.02em;margin-bottom:18px;">${rightLabel}</div>
                ${rightPts.map((pt) => `<div style="display:flex;align-items:flex-start;gap:10px;font-family:'Inter',sans-serif;font-size:26px;font-weight:700;line-height:1.25;margin-bottom:12px;"><span style="color:#4ADE80;font-weight:900;">✓</span><span>${esc(pt)}</span></div>`).join("")}
              </div>
              <div>
                <div style="font-family:'Inter',sans-serif;font-size:18px;font-weight:800;color:#FF6B6B;margin-bottom:8px;">UPGRADED</div>
                <div style="height:16px;background:rgba(255,255,255,0.18);border-radius:999px;overflow:hidden;">
                  <div id="${id}-rbar" style="height:100%;width:0%;background:#E11D24;border-radius:999px;"></div>
                </div>
              </div>
            </div>
          </div>
          ${verdict ? `<div id="${id}-verdict" style="padding:22px 28px;background:#E11D24;color:#FFFFFF;border:5px solid #111111;box-shadow:8px 8px 0px #111111;font-family:'Montserrat',sans-serif;font-size:30px;font-weight:900;text-align:center;text-transform:uppercase;">★ ${verdict}</div>` : ""}
        </div>
      `;
      animScript += `
        tl.fromTo("#${id}-left", { x: -45, opacity: 0 }, { x: 0, opacity: 1, duration: 0.48, ease: "power4.out" }, 0.08);
        tl.fromTo("#${id}-right", { x: 45, opacity: 0 }, { x: 0, opacity: 1, duration: 0.48, ease: "power4.out" }, 0.16);
        tl.to("#${id}-lbar", { width: "36%", duration: 0.8, ease: "power3.out" }, 0.3);
        tl.to("#${id}-rbar", { width: "94%", duration: 0.95, ease: "power3.out" }, 0.35);
        ${verdict ? `tl.fromTo("#${id}-verdict", { y: 28, scale: 0.92, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.6)" }, 0.5);` : ""}
      `;
    } else if (itemsList && itemsList.length > 0) {
      const useGrid = layoutVariant === "grid" && itemsList.length >= 2;
      const useTimeline = layoutVariant === "timeline";
      centerBlock = `
        <div style="flex:1;display:${useGrid ? "grid" : "flex"};${useGrid ? "grid-template-columns:1fr 1fr;align-content:center;" : "flex-direction:column;justify-content:center;"}gap:24px;${useTimeline ? `padding-left:26px;border-left:8px solid ${edAccent};` : ""}">
          ${itemsList.slice(0, 3).map((item, ii) => `
            <div id="${id}-item-${ii}" style="padding:${useGrid ? "26px 22px" : "30px 32px"};background:${isBrick ? "#111111" : "#FFFFFF"};color:${isBrick ? "#FFFFFF" : edInk};border:5px solid #111111;box-shadow:10px 10px 0px ${isBrick ? "#FFFFFF" : edAccent};transform:rotate(${ii % 2 === 0 ? "-0.8deg" : "0.8deg"});display:flex;${useGrid ? "flex-direction:column;align-items:flex-start;" : "align-items:center;"}gap:20px;">
              <div style="width:72px;height:72px;border-radius:14px;background:${edAccent};display:flex;align-items:center;justify-content:center;flex-shrink:0;border:3px solid #111111;">
                ${renderTopicIcon(item.icon || iconKind, "#FFFFFF", 38)}
              </div>
              <div style="flex:1;">
                <div style="font-family:'Anton',sans-serif;font-size:${useGrid ? "38px" : "44px"};line-height:1.05;letter-spacing:0.01em;text-transform:uppercase;">${esc(item.title || item.label || "")}</div>
                ${item.subtitle || item.description ? `<div style="margin-top:8px;font-family:'Inter',sans-serif;font-size:${useGrid ? "22px" : "26px"};font-weight:700;opacity:0.8;">${esc(item.subtitle || item.description)}</div>` : ""}
              </div>
              ${useGrid ? "" : `<div style="font-family:'Anton',sans-serif;font-size:42px;color:${edAccent};opacity:0.9;">0${ii + 1}</div>`}
            </div>
          `).join("")}
        </div>
      `;
      itemsList.slice(0, 3).forEach((_, ii) => {
        animScript += `tl.fromTo("#${id}-item-${ii}", { x: ${ii % 2 === 0 ? -44 : 44}, opacity: 0 }, { x: 0, opacity: 1, duration: 0.48, ease: "power4.out" }, ${(0.1 + ii * 0.16).toFixed(2)});\n`;
      });
    } else if (scene.scene_type === "cta_outro") {
      const handleText = esc(p.handle || subheading || "SUBSCRIBE FOR MORE");
      centerBlock = `
        <div style="flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:34px;text-align:center;">
          <div id="${id}-cta" style="padding:36px 44px;background:#111111;color:#FFFFFF;border:6px solid #FFFFFF;box-shadow:14px 14px 0px #111111;transform:rotate(-1.2deg);">
            <div style="display:flex;align-items:center;justify-content:center;gap:18px;margin-bottom:14px;">
              ${renderTopicIcon("youtube", "#FF2A2A", 52)}
              <span style="font-family:'Anton',sans-serif;font-size:54px;letter-spacing:0.03em;">${handleText}</span>
            </div>
            <div style="font-family:'Inter',sans-serif;font-size:26px;font-weight:700;color:#E2E8F0;">LIKE • COMMENT • FOLLOW FOR NEXT DROP</div>
          </div>
          <div id="${id}-arrow" style="display:inline-flex;align-items:center;gap:14px;padding:16px 32px;background:#FFFFFF;color:#111111;border:4px solid #111111;font-family:'Anton',sans-serif;font-size:36px;border-radius:999px;">
            <span>WATCH NEXT</span><span>↓</span>
          </div>
        </div>
      `;
      animScript += `
        tl.fromTo("#${id}-cta", { y: 34, scale: 0.92, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.5)" }, 0.12);
        tl.fromTo("#${id}-arrow", { y: -10, opacity: 0 }, { y: 6, opacity: 1, duration: 0.55, ease: "power2.inOut" }, 0.35);
      `;
    } else if (explicitVid) {
      centerBlock = `
        <div id="${id}-sticker" class="ed-sticker" style="flex:1;max-height:640px;margin:16px 0;transform:rotate(${tilt});">
          <video id="${id}-video" src="${explicitVid}" class="clip" data-start="0" data-duration="${dur}" muted></video>
        </div>
        ${subheading ? `<div class="ed-sub" style="text-align:center;">${subheading}</div>` : ""}
      `;
    } else if (imgSrc) {
      centerBlock = `
        <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:28px;">
          <div id="${id}-sticker" class="ed-sticker ${useHalftone ? "ed-halftone" : ""}" style="height:540px;transform:rotate(${tilt});">
            <img id="${id}-imgel" src="${imgSrc}" alt="" />
          </div>
          ${subheading ? `<div id="${id}-sub" class="ed-sub" style="text-align:center;color:${isBrick ? "#FFFFFF" : "#E11D24"};">${subheading}</div>` : ""}
        </div>
      `;
    } else {
      centerBlock = `
        <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:24px;">
          ${subheading ? `<div class="ed-sub" style="color:${isBrick ? "#FFFFFF" : "#E11D24"};">${subheading}</div>` : ""}
        </div>
      `;
    }

    bodyHtml = `
      ${bgLayer}
      <div class="ed-stage">
        <div>
          <div class="ed-meta-row" id="${id}-meta">
            <div class="ed-tag ${isBrick ? "ed-tag-light" : ""}">${badge}</div>
            <div class="ed-counter">${counter}</div>
          </div>
          <div id="${id}-head" class="ed-display" style="font-size:98px;line-height:0.96;margin-bottom:10px;">${headlineHtml}</div>
          <div id="${id}-rule" style="width:180px;height:8px;background:${isBrick ? "#FFFFFF" : "#E11D24"};margin-top:14px;transform-origin:left;"></div>
        </div>
        ${centerBlock}
      </div>
    `;

    animScript = `
      tl.fromTo("#${id}-meta", { y: -18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power4.out" }, 0);
      tl.fromTo("#${id}-head", { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power4.out" }, 0.04);
      tl.fromTo("#${id}-rule", { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: "power3.out" }, 0.12);
      ${animScript}
      ${imgSrc && scene.scene_type !== "stat_callout" && !isComparison && !itemsList && scene.scene_type !== "cta_outro" ? `tl.fromTo("#${id}-sticker", { y: 40, scale: 0.93, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.58, ease: "expo.out" }, 0.1); tl.to("#${id}-imgel", { scale: 1.07, duration: ${dur}, ease: "none" }, 0);` : ""}
      ${subheading ? `tl.fromTo("#${id}-sub", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, 0.22);` : ""}
      ${isBrick ? `tl.to("#${id}-d1", { y: -70, rotation: 95, opacity: 0.2, duration: ${dur}, ease: "none" }, 0); tl.to("#${id}-d2", { y: -90, rotation: -60, opacity: 0.2, duration: ${dur}, ease: "none" }, 0);` : ""}
    `;

    return {
      extraSfx,
      html: `<template>
  <style>${baseSceneHead(isBrick ? edBrickBg : edPaperBg, edAccent, isBrick ? "#FFFFFF" : edInk)}${buildEditorialStyles()}.ed-tag{box-shadow:4px 4px 0px ${edAccent};}</style>
  <div id="root" class="${isBrick ? "ed-root-brick" : "ed-root-paper"}" style="background-color:${isBrick ? edBrickBg : edPaperBg};color:${isBrick ? "#FFFFFF" : edInk};" data-composition-id="${id}" data-width="1080" data-height="1920">
    ${bodyHtml}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${animScript}
    window.__timelines = window.__timelines || {};
    window.__timelines["${id}"] = tl;
    tl.seek(0);
  </script>
</template>`,
    };
  }

  const headerBlock = `
    <div class="hf-progress-wrap"><div class="hf-progress-fill" style="width:${progressPct}%;"></div></div>
    <div id="${id}-head" class="clip" data-start="0" data-duration="${dur}">
      <div class="hf-header">
        <div class="hf-pill">${renderTopicIcon(iconKind, accent, 24)}<span>${badge}</span></div>
        <div class="hf-step-num">${counter}</div>
      </div>
    </div>
  `;

  const bottomDeck = `
    <div class="hf-bottom-deck" data-layout-ignore="true">
      <div style="display:flex;align-items:center;gap:12px;">
        ${renderTopicIcon(iconKind, accent, 24)}
        <span style="font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:700;color:#94a3b8;letter-spacing:0.06em;">${esc(tags[0] || "PRO BRIEF")}</span>
      </div>
      <div class="hf-eq">
        ${[14, 24, 18, 28, 16, 22, 26, 15, 20].map((h, i) => `<div id="${id}-eq${i}" class="hf-eq-bar" style="height:${h}px;"></div>`).join("")}
      </div>
    </div>
  `;

  // 1. HOOK SCENE — Full-bleed split/hero stage + huge object visual + bold headline card
  if (scene.scene_type === "title_hook") {
    const hasSplit = Boolean(blurryFb && crispFb && !explicitImg);
    const stageBlock = buildDeviceShowcase(`${episodeTitle} ${heading} ${subheading}`, accent, iconKind, imgSrc, id);
    bodyHtml = `
      ${
        hasSplit
          ? `<div id="${id}-bg-a" style="position:absolute;inset:0;"><img src="${blurryFb}" style="width:100%;height:100%;object-fit:cover;" alt="" /></div>
             <div id="${id}-bg-b" style="position:absolute;inset:0;overflow:hidden;clip-path:inset(0 0 0 55%);"><img src="${crispFb}" style="width:100%;height:100%;object-fit:cover;" alt="" /></div>
             <div class="hf-scrim"></div>
             <div id="${id}-div" data-layout-allow-overlap="true" style="position:absolute;top:0;bottom:0;left:0;width:4px;background:linear-gradient(180deg,transparent,${accent} 20%,#ffffff 50%,#ffd166 80%,transparent);box-shadow:0 0 28px 6px ${accent}aa;z-index:5;"></div>`
          : `${imgSrc ? `<div id="${id}-bg-a" class="hf-bg-photo"><img src="${imgSrc}" alt="" /></div>` : ""}<div class="hf-scrim"></div><div class="hf-glow"></div><div class="hf-glow-bottom"></div><div class="hf-grid"></div>`
      }
      <div class="hf-spark" id="${id}-sp1" style="left:190px;top:410px;"></div>
      <div class="hf-spark" id="${id}-sp2" style="left:820px;top:360px;background:${accent};box-shadow:0 0 14px 3px ${accent};"></div>
      <div class="hf-spark" id="${id}-sp3" style="left:720px;top:1440px;"></div>
      <div class="hf-safe" style="justify-content:space-between;">
        <div>
          ${headerBlock}
          ${hasSplit ? `<div style="height:440px;"></div>` : stageBlock}
        </div>
        <div id="${id}-card" class="clip" data-start="0" data-duration="${dur}" style="padding:34px 34px;border-radius:30px;background:rgba(6,10,22,0.86);border:1.5px solid rgba(255,255,255,0.18);backdrop-filter:blur(18px);box-shadow:0 28px 70px rgba(0,0,0,0.75);">
          <div style="font-family:'JetBrains Mono',monospace;font-size:22px;font-weight:800;color:${accent};letter-spacing:0.12em;margin-bottom:12px;" data-layout-ignore="true">${esc(tags[1] || tags[0])}</div>
          <div class="hf-h1" style="font-size:66px;margin-bottom:14px;">${heading}</div>
          <div style="width:160px;height:6px;border-radius:99px;background:${accent};box-shadow:0 0 18px ${accent};margin-bottom:16px;"></div>
          ${subheading ? `<div style="font-size:32px;font-weight:700;color:#e2e8f0;line-height:1.25;">${subheading}</div>` : ""}
        </div>
      </div>
      ${bottomDeck}
    `;
    animScript = `
      tl.fromTo("#${id}-card", { y: 30, scale: 0.95 }, { y: 0, scale: 1, duration: 0.45, ease: "back.out(1.4)" }, 0.04);
      ${hasSplit ? `tl.fromTo("#${id}-bg-a", { scale: 1.04 }, { scale: 1.12, duration: ${dur}, ease: "none" }, 0); tl.fromTo("#${id}-bg-b", { scale: 1.04, clipPath: "inset(0 0 0 55%)" }, { scale: 1.12, clipPath: "inset(0 0 0 18%)", duration: 1.15, ease: "power3.inOut" }, 0.55); tl.fromTo("#${id}-div", { x: 594 }, { x: 194, duration: 1.15, ease: "power3.inOut" }, 0.55);` : `tl.fromTo("#${id}-stage", { y: 20, scale: 0.96 }, { y: 0, scale: 1, duration: 0.5, ease: "power3.out" }, 0); tl.fromTo("#${id}-dev-l", { x: -24 }, { x: 0, duration: 0.55, ease: "power3.out" }, 0.05); tl.fromTo("#${id}-dev-r", { x: 24 }, { x: 0, duration: 0.55, ease: "back.out(1.4)" }, 0.12);`}
      tl.fromTo("#${id}-sp1", { y: 0, opacity: 0.9 }, { y: -90, opacity: 0, duration: 1.8, ease: "power1.out" }, 0.3);
      tl.fromTo("#${id}-sp2", { y: 0, opacity: 0.9 }, { y: -110, opacity: 0, duration: 2.0, ease: "power1.out" }, 0.5);
    `;
  }
  // 2. INTERACTIVE CAMERA UI
  else if (
    (scene.scene_type === "concept_cards" || scene.scene_type === "media_clip") &&
    /pro mode|open.*camera|swipe to|camera app/i.test(contextAll) &&
    !explicitImg &&
    !explicitVid
  ) {
    const vfImg = crispFb || heroFb || "";
    bodyHtml = `
      ${vfImg ? `<div class="hf-bg-photo"><img src="${vfImg}" alt="" /></div>` : ""}
      <div class="hf-scrim"></div><div class="hf-glow"></div><div class="hf-grid"></div>
      <div class="hf-safe" style="justify-content:space-between;">
        <div>
          ${headerBlock}
          <div class="hf-h1">${heading}</div>
        </div>
        <div id="${id}-phone" class="clip" data-start="0" data-duration="${dur}" style="width:100%;border-radius:36px;padding:16px;background:linear-gradient(145deg,#2a3347,#0d121f);border:2px solid rgba(255,255,255,0.2);box-shadow:0 32px 80px rgba(0,0,0,0.8),0 0 44px ${accent}28;">
          <div style="position:relative;height:780px;border-radius:26px;background:#080b14;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">
            ${vfImg ? `<img src="${vfImg}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.55;" alt="" />` : ""}
            <div style="position:relative;z-index:2;display:flex;justify-content:space-between;padding:22px 26px;background:linear-gradient(180deg,rgba(0,0,0,0.75),transparent);font-size:21px;color:#e2e8f0;" data-layout-ignore="true">
              <span>12MP · 3:4</span><span style="color:#ffd166;font-weight:700;">SAMSUNG CAMERA</span><span>4K 60</span>
            </div>
            <div id="${id}-drawer" style="position:absolute;left:28px;right:28px;top:120px;bottom:130px;z-index:5;border-radius:26px;background:rgba(10,14,26,0.95);border:1px solid rgba(255,255,255,0.22);padding:26px;display:grid;grid-template-columns:repeat(3,1fr);gap:18px;align-content:center;">
              <div id="${id}-pro" style="border-radius:22px;padding:28px 10px;background:${accent}2e;border:2px solid ${accent};display:flex;flex-direction:column;align-items:center;gap:12px;color:#ffffff;font-size:22px;font-weight:800;box-shadow:0 0 28px ${accent}66;" data-layout-ignore="true">
                ${renderTopicIcon("camera", accent, 40)}
                <span>PRO</span>
              </div>
              ${["PRO VIDEO", "NIGHT", "HYPERLAPSE", "EXPERT RAW", "PANORAMA"]
                .map(
                  (m) =>
                    `<div style="border-radius:22px;padding:28px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#cbd5e1;font-size:20px;font-weight:700;" data-layout-ignore="true">${m}</div>`
                )
                .join("")}
            </div>
            <div style="position:absolute;left:0;right:0;bottom:0;height:100px;background:rgba(0,0,0,0.86);display:flex;align-items:center;justify-content:center;gap:38px;z-index:4;font-size:22px;font-weight:700;color:#94a3b8;" data-layout-ignore="true">
              <span>PORTRAIT</span><span>PHOTO</span><span>VIDEO</span><span style="color:#ffd166;border-bottom:3px solid #ffd166;padding-bottom:6px;">MORE</span>
            </div>
            <div id="${id}-touch" style="position:absolute;left:0;top:0;width:58px;height:58px;border-radius:50%;background:radial-gradient(circle,${accent}ee 0%,${accent}33 65%,transparent 100%);border:2px solid #fff;z-index:20;box-shadow:0 0 24px ${accent};"></div>
          </div>
        </div>
      </div>
      ${bottomDeck}
    `;
    const swipeAt = Math.min(1.1, dur * 0.32);
    const tapAt = Math.min(dur - 0.5, dur * 0.65);
    animScript = `
      tl.fromTo("#${id}-phone", { y: 36, opacity: 0.7 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, 0);
      tl.fromTo("#${id}-touch", { x: 260, y: 705, opacity: 0, scale: 0.8 }, { x: 560, y: 705, opacity: 1, scale: 1, duration: 0.5, ease: "power2.inOut" }, ${swipeAt.toFixed(2)});
      tl.fromTo("#${id}-drawer", { y: 120, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "back.out(1.2)" }, ${(swipeAt + 0.48).toFixed(2)});
      tl.to("#${id}-touch", { x: 130, y: 240, duration: 0.38, ease: "power2.inOut" }, ${(tapAt - 0.35).toFixed(2)});
      tl.to("#${id}-touch", { scale: 1.45, opacity: 0, duration: 0.28, ease: "power2.out" }, ${tapAt.toFixed(2)});
      tl.fromTo("#${id}-pro", { scale: 1 }, { scale: 1.08, duration: 0.26, ease: "back.out(2)" }, ${tapAt.toFixed(2)});
    `;
    extraSfx.push({ file: "click-soft.mp3", offset: tapAt, vol: 0.55 });
  }
  // 3. COMPARISON SCENE — Full-height side-by-side split visual cards + meter bars + verdict banner
  else if (scene.scene_type === "comparison") {
    const left = p.left || { label: "Before", points: [] };
    const right = p.right || { label: "After", points: [] };
    const renderPts = (pts) =>
      (pts || [])
        .slice(0, 3)
        .map((pt) => `<div style="font-size:25px;font-weight:700;color:#f1f5f9;margin-top:12px;line-height:1.3;">• ${esc(pt)}</div>`)
        .join("");
    const leftImg = blurryFb || imgSrc;
    const rightImg = crispFb || imgSrc;
    const isCameraOptics = Boolean(blurryFb && crispFb) || /zoom|camera|firework|trail|shutter/i.test(contextAll);
    bodyHtml = `
      ${imgSrc ? `<div class="hf-bg-photo"><img src="${imgSrc}" alt="" /></div>` : ""}
      <div class="hf-scrim"></div><div class="hf-glow"></div><div class="hf-glow-bottom"></div><div class="hf-grid"></div>
      <div class="hf-safe" style="justify-content:space-between;">
        <div>
          ${headerBlock}
          <div class="hf-h1">${heading}</div>
        </div>
        <div id="${id}-grid" class="clip" data-start="0" data-duration="${dur}" style="display:grid;grid-template-columns:1fr 1fr;gap:20px;flex:1;margin-bottom:20px;">
          <div id="${id}-l" style="position:relative;border-radius:28px;overflow:hidden;background:rgba(24,14,22,0.92);border:2px solid rgba(255,92,122,0.72);display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 24px 60px rgba(0,0,0,0.65);">
            <div style="position:relative;height:280px;background:#090d16;overflow:hidden;display:flex;align-items:center;justify-content:center;">
              ${leftImg ? `<img src="${leftImg}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.45;filter:blur(3px) grayscale(0.4);" alt="" />` : ""}
              ${!isCameraOptics ? `<div style="position:relative;z-index:2;width:96px;height:96px;border-radius:50%;border:6px solid rgba(255,92,122,0.25);border-top-color:#ff5c7a;display:flex;align-items:center;justify-content:center;background:rgba(5,7,14,0.75);">${renderTopicIcon("clock", "#ff5c7a", 42)}</div>` : ""}
              <div style="position:absolute;top:16px;left:16px;padding:8px 14px;border-radius:10px;background:rgba(255,59,92,0.9);font-family:'JetBrains Mono',monospace;font-size:19px;font-weight:800;color:#fff;" data-layout-ignore="true">✕ ${esc(left.label)}</div>
            </div>
            <div style="padding:22px 22px 26px;flex:1;display:flex;flex-direction:column;justify-content:space-between;">
              <div>${renderPts(left.points)}</div>
              <div style="margin-top:20px;">
                <div style="font-family:'JetBrains Mono',monospace;font-size:18px;color:#ff8fa3;margin-bottom:8px;" data-layout-ignore="true">BASELINE</div>
                <div style="height:12px;border-radius:99px;background:rgba(255,255,255,0.1);overflow:hidden;">
                  <div id="${id}-bl" style="width:42%;height:100%;border-radius:99px;background:#ff5c7a;"></div>
                </div>
              </div>
            </div>
          </div>
          <div id="${id}-r" style="position:relative;border-radius:28px;overflow:hidden;background:rgba(10,24,32,0.94);border:2px solid ${accent};display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 24px 60px rgba(0,0,0,0.75),0 0 38px ${accent}33;">
            <div style="position:relative;height:280px;background:#090d16;overflow:hidden;display:flex;align-items:center;justify-content:center;">
              ${rightImg ? `<img src="${rightImg}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.95;" alt="" />` : ""}
              ${
                isCameraOptics
                  ? `<svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;" viewBox="0 0 370 280" fill="none">
                       <path id="${id}-t1" d="M 185 150 Q 120 75 75 42" stroke="#ffd166" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="160" stroke-dashoffset="160" />
                       <path id="${id}-t2" d="M 185 150 Q 245 70 295 46" stroke="${accent}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="160" stroke-dashoffset="160" />
                     </svg>`
                  : `<div style="position:relative;z-index:2;width:104px;height:104px;border-radius:26px;border:2.5px solid ${accent};background:rgba(5,7,14,0.82);box-shadow:0 0 36px ${accent}66;display:flex;align-items:center;justify-content:center;">${renderTopicIcon(iconKind, accent, 52)}</div>`
              }
              <div style="position:absolute;top:16px;left:16px;padding:8px 14px;border-radius:10px;background:rgba(16,185,129,0.94);font-family:'JetBrains Mono',monospace;font-size:19px;font-weight:800;color:#042f2e;" data-layout-ignore="true">✓ ${esc(right.label)}</div>
            </div>
            <div style="padding:22px 22px 26px;flex:1;display:flex;flex-direction:column;justify-content:space-between;">
              <div>${renderPts(right.points)}</div>
              <div style="margin-top:20px;">
                <div style="font-family:'JetBrains Mono',monospace;font-size:18px;color:#34d399;margin-bottom:8px;" data-layout-ignore="true">OPTIMAL</div>
                <div style="height:12px;border-radius:99px;background:rgba(255,255,255,0.1);overflow:hidden;">
                  <div id="${id}-br" style="width:94%;height:100%;border-radius:99px;background:linear-gradient(90deg,${accent},#34d399);box-shadow:0 0 16px ${accent};"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div id="${id}-verdict" class="clip" data-start="0.25" data-duration="${Math.max(0.4, dur - 0.25).toFixed(2)}" style="padding:20px 26px;border-radius:22px;background:rgba(12,18,34,0.92);border:1.5px solid ${accent}66;display:flex;align-items:center;justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:14px;">
            ${renderTopicIcon(iconKind, accent, 30)}
            <span style="font-size:26px;font-weight:800;color:#ffffff;">${verdict || esc(right.label) + " wins on speed & clarity"}</span>
          </div>
          <span style="font-family:'JetBrains Mono',monospace;font-size:22px;font-weight:900;color:#34d399;" data-layout-ignore="true">VERIFIED</span>
        </div>
      </div>
      ${bottomDeck}
    `;
    animScript = `
      tl.fromTo("#${id}-l", { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.42, ease: "power3.out" }, 0.06);
      tl.fromTo("#${id}-r", { x: 30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.42, ease: "back.out(1.4)" }, 0.24);
      tl.fromTo("#${id}-bl", { scaleX: 0, transformOrigin: "left" }, { scaleX: 1, duration: 0.8, ease: "power2.out" }, 0.3);
      tl.fromTo("#${id}-br", { scaleX: 0, transformOrigin: "left" }, { scaleX: 1, duration: 0.95, ease: "power3.out" }, 0.45);
      ${isCameraOptics ? `tl.fromTo("#${id}-t1", { strokeDashoffset: 160, opacity: 0.2 }, { strokeDashoffset: 0, opacity: 1, duration: 0.65, ease: "power2.out" }, 0.6); tl.fromTo("#${id}-t2", { strokeDashoffset: 160, opacity: 0.2 }, { strokeDashoffset: 0, opacity: 1, duration: 0.65, ease: "power2.out" }, 0.72);` : ""}
    `;
    extraSfx.push({ file: "pop.mp3", offset: 0.35, vol: 0.4 });
  }
  // 4. STAT CALLOUT — Visual Proof Stage + Oversized Animated Telemetry Ring & Gauge
  else if (scene.scene_type === "stat_callout") {
    const stat = esc(p.stat || "5x");
    const label = esc(p.label || heading || "Performance Leap");
    const sub = esc(p.sublabel || "");
    const hasCompare = Boolean(blurryFb && crispFb);
    bodyHtml = `
      ${imgSrc ? `<div class="hf-bg-photo"><img src="${imgSrc}" alt="" /></div>` : ""}
      <div class="hf-scrim"></div><div class="hf-glow"></div><div class="hf-glow-bottom"></div><div class="hf-grid"></div>
      <div class="hf-safe" style="justify-content:space-between;">
        <div>
          ${headerBlock}
          <div class="hf-h1">${heading || label}</div>
        </div>
        ${
          hasCompare
            ? `<div id="${id}-cmp" class="hf-photo-stage clip" data-start="0" data-duration="${dur}" style="height:360px;margin-bottom:20px;">
                 <img src="${blurryFb}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.4);" alt="" />
                 <div id="${id}-cw" style="position:absolute;inset:0;overflow:hidden;clip-path:inset(0 0 0 80%);"><img src="${crispFb}" style="width:100%;height:100%;object-fit:cover;transform:scale(1.4);" alt="" /></div>
                 <div id="${id}-wl" style="position:absolute;top:0;bottom:0;left:0;width:4px;background:${accent};box-shadow:0 0 20px 4px ${accent};z-index:5;"></div>
               </div>`
            : buildDeviceShowcase(`${episodeTitle} ${label}`, accent, iconKind, imgSrc, id, false).replace('height:460px;', 'height:380px;margin-bottom:20px;')
        }
        <div id="${id}-box" class="clip" data-start="0.05" data-duration="${Math.max(0.4, dur - 0.05).toFixed(2)}" style="padding:34px 32px;border-radius:30px;background:rgba(12,18,34,0.92);border:2px solid ${accent}77;box-shadow:0 26px 64px rgba(0,0,0,0.7),0 0 48px ${accent}28;">
          <div style="display:flex;align-items:center;gap:28px;margin-bottom:22px;">
            <svg width="136" height="136" viewBox="0 0 136 136" style="flex-shrink:0;">
              <circle cx="68" cy="68" r="54" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="12" />
              <circle id="${id}-arc" cx="68" cy="68" r="54" fill="none" stroke="${accent}" stroke-width="12" stroke-linecap="round" transform="rotate(-90 68 68)" stroke-dasharray="339" stroke-dashoffset="339" />
            </svg>
            <div>
              <div style="font-family:'Montserrat',sans-serif;font-size:88px;font-weight:900;color:${accent};line-height:1;text-shadow:0 0 36px ${accent}66;">${stat}</div>
              <div style="font-size:32px;font-weight:800;color:#ffffff;margin-top:8px;">${label}</div>
            </div>
          </div>
          ${sub ? `<div style="font-size:26px;font-weight:600;color:#cbd5e1;margin-bottom:18px;">${sub}</div>` : ""}
          <div style="height:14px;border-radius:99px;background:rgba(255,255,255,0.1);overflow:hidden;">
            <div id="${id}-bar" style="width:92%;height:100%;border-radius:99px;background:linear-gradient(90deg,${accent},#ffd166);box-shadow:0 0 18px ${accent};"></div>
          </div>
        </div>
      </div>
      ${bottomDeck}
    `;
    animScript = `
      tl.fromTo("#${id}-box", { y: 26, scale: 0.94, opacity: 0.3 }, { y: 0, scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.4)" }, 0.05);
      tl.fromTo("#${id}-arc", { strokeDashoffset: 339 }, { strokeDashoffset: 36, duration: 1.05, ease: "power3.out" }, 0.15);
      tl.fromTo("#${id}-bar", { scaleX: 0, transformOrigin: "left" }, { scaleX: 1, duration: 0.95, ease: "power3.out" }, 0.25);
      ${hasCompare ? `tl.fromTo("#${id}-cw", { clipPath: "inset(0 0 0 82%)" }, { clipPath: "inset(0 0 0 12%)", duration: 1.35, ease: "power2.inOut" }, 0.4); tl.fromTo("#${id}-wl", { x: 672 }, { x: 98, duration: 1.35, ease: "power2.inOut" }, 0.4);` : ""}
    `;
    extraSfx.push({ file: "ping.mp3", offset: 0.4, vol: 0.45 });
  }
  // 5. CONCEPT CARDS — Headline + Hero Object Stage + Staggered Glass Feature Cards (with layout_variant)
  else if (scene.scene_type === "concept_cards") {
    const items = Array.isArray(p.items) ? p.items.slice(0, 3) : [];
    const variant = String(scene.layout_variant || p.layout_variant || (idx % 3 === 1 ? "grid" : idx % 3 === 2 ? "timeline" : "stacked")).toLowerCase();
    const isGrid = variant === "grid" && items.length >= 2;
    const isTimeline = variant === "timeline";
    const cardsHtml = items
      .map(
        (item, i) => `
        <div id="${id}-c${i}" class="clip" data-start="${(i * 0.14).toFixed(2)}" data-duration="${Math.max(0.4, dur - i * 0.14).toFixed(2)}"
          style="padding:${isGrid ? "24px 20px" : "22px 26px"};border-radius:${theme?.style === "swiss_blueprint" || theme?.style === "cyber_hud" ? "8px" : "24px"};background:rgba(12,18,34,0.92);border:1.5px solid ${(item.color || accent)}66;display:flex;flex-direction:${isGrid ? "column" : "row"};align-items:${isGrid ? "flex-start" : "center"};justify-content:space-between;gap:${isGrid ? "14px" : "18px"};box-shadow:0 18px 44px rgba(0,0,0,0.55);${isTimeline ? `border-left:6px solid ${item.color || accent};` : ""}">
          <div style="display:flex;flex-direction:${isGrid ? "column" : "row"};align-items:${isGrid ? "flex-start" : "center"};gap:18px;">
            <div style="width:54px;height:54px;border-radius:16px;background:${(item.color || accent)}22;border:1.5px solid ${(item.color || accent)}77;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              ${renderTopicIcon(item.icon || iconKind, item.color || accent, 28)}
            </div>
            <div>
              <div style="font-size:${isGrid ? "28px" : "32px"};font-weight:800;color:#ffffff;margin-bottom:4px;">${esc(item.title)}</div>
              ${item.subtitle ? `<div style="font-size:${isGrid ? "22px" : "25px"};font-weight:500;color:#94a3b8;">${esc(item.subtitle)}</div>` : ""}
            </div>
          </div>
          ${isGrid ? "" : `<div style="font-family:'JetBrains Mono',monospace;font-size:22px;font-weight:900;color:${item.color || accent};" data-layout-ignore="true">0${i + 1}</div>`}
        </div>`
      )
      .join("\n");

    const heroHeight = items.length >= 3 ? 280 : 390;
    const stageHtml = buildDeviceShowcase(`${episodeTitle} ${heading}`, accent, iconKind, heroFb || imgSrc, id, false).replace('height:460px;', `height:${heroHeight}px;`);
    const listWrapStyle = isGrid
      ? "display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:20px;"
      : isTimeline
        ? `display:flex;flex-direction:column;gap:18px;margin-top:20px;padding-left:20px;border-left:2px dashed ${accent}55;`
        : "display:flex;flex-direction:column;gap:16px;margin-top:20px;";
    bodyHtml = `
      ${imgSrc ? `<div class="hf-bg-photo"><img src="${imgSrc}" alt="" /></div>` : ""}
      <div class="hf-scrim"></div><div class="hf-glow"></div><div class="hf-glow-bottom"></div><div class="hf-grid"></div>
      <div class="hf-safe" style="justify-content:space-between;">
        <div>
          ${headerBlock}
          <div class="hf-h1">${heading}</div>
        </div>
        ${stageHtml}
        <div style="${listWrapStyle}">
          ${cardsHtml}
        </div>
      </div>
      ${bottomDeck}
    `;
    animScript = items
      .map(
        (_, i) =>
          `tl.fromTo("#${id}-c${i}", { x: -34, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: "back.out(1.4)" }, ${(0.1 + i * 0.16).toFixed(2)});`
      )
      .join("\n");
  }
  // 6. CODE HIGHLIGHT or INTERACTIVE FOCUS VIEWFINDER
  else if (scene.scene_type === "code_highlight") {
    const rawCode = String(p.code || "");
    const cap = esc(p.caption || "");
    if (!isLikelyCode(rawCode) && /focus|record|tap|shoot|capture|camera/i.test(`${heading} ${rawCode} ${cap}`)) {
      const vfImg = crispFb || imgSrc || "";
      bodyHtml = `
        ${vfImg ? `<div id="${id}-vf" style="position:absolute;inset:0;"><img src="${vfImg}" style="width:100%;height:100%;object-fit:cover;" alt="" /></div>` : ""}
        <div class="hf-scrim"></div>
        <div class="hf-safe" style="justify-content:space-between;">
          <div>
            ${headerBlock}
            <div class="hf-h1">${heading}</div>
          </div>
          <div id="${id}-ret" class="clip" data-start="0.15" data-duration="${Math.max(0.4, dur - 0.15).toFixed(2)}" style="align-self:center;position:relative;width:180px;height:180px;">
            <div style="position:absolute;top:-40px;left:0;right:0;text-align:center;font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:800;color:#ffd166;" data-layout-ignore="true">AF LOCKED</div>
            <div id="${id}-rip" style="position:absolute;inset:-26px;border-radius:50%;border:3px solid ${accent};"></div>
            <div style="width:100%;height:100%;border:3px solid #ffd166;border-radius:18px;box-shadow:0 0 32px rgba(255,209,102,0.55);display:flex;align-items:center;justify-content:center;">
              ${renderTopicIcon("camera", "#ffd166", 44)}
            </div>
          </div>
          <div id="${id}-hud" class="clip" data-start="0" data-duration="${dur}" style="padding:22px 28px;border-radius:26px;background:rgba(8,12,24,0.88);border:1.5px solid rgba(255,255,255,0.18);display:flex;align-items:center;justify-content:space-between;">
            <div style="font-size:28px;font-weight:800;color:#e2e8f0;">${esc(rawCode || cap)}</div>
            <div style="width:74px;height:74px;border-radius:50%;border:4px solid #fff;display:flex;align-items:center;justify-content:center;">
              <div id="${id}-core" style="width:52px;height:52px;border-radius:50%;background:#ff3b5c;box-shadow:0 0 24px rgba(255,59,92,0.75);"></div>
            </div>
          </div>
        </div>
        ${bottomDeck}
      `;
      const recAt = Math.min(dur - 0.5, dur * 0.6);
      animScript = `
        ${vfImg ? `tl.fromTo("#${id}-vf", { filter: "blur(8px)", scale: 1.06 }, { filter: "blur(0px)", scale: 1.0, duration: 0.55, ease: "power3.out" }, 0.3);` : ""}
        tl.fromTo("#${id}-ret", { scale: 1.45, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.8)" }, 0.3);
        tl.fromTo("#${id}-rip", { scale: 0.5, opacity: 0.9 }, { scale: 1.7, opacity: 0, duration: 0.65, ease: "power2.out" }, 0.33);
        tl.fromTo("#${id}-core", { scale: 1, borderRadius: "50%" }, { scale: 0.65, borderRadius: "10px", duration: 0.22, ease: "back.out(2)" }, ${recAt.toFixed(2)});
      `;
      extraSfx.push({ file: "click-soft.mp3", offset: 0.32, vol: 0.55 }, { file: "ping.mp3", offset: recAt, vol: 0.42 });
    } else {
      bodyHtml = `
        ${imgSrc ? `<div class="hf-bg-photo"><img src="${imgSrc}" alt="" /></div>` : ""}
        <div class="hf-scrim"></div><div class="hf-glow"></div><div class="hf-glow-bottom"></div><div class="hf-grid"></div>
        <div class="hf-safe" style="justify-content:space-between;">
          <div>
            ${headerBlock}
            <div class="hf-h1">${heading}</div>
          </div>
          ${imgSrc ? `<div id="${id}-img" class="hf-photo-stage clip" data-start="0" data-duration="${dur}" style="height:290px;margin-bottom:18px;"><img src="${imgSrc}" alt="" /></div>` : ""}
          <div id="${id}-code" class="clip" data-start="0" data-duration="${dur}" style="padding:32px;border-radius:26px;background:#090d18;border:1.5px solid ${accent}66;box-shadow:0 24px 60px rgba(0,0,0,0.75);flex:1;display:flex;flex-direction:column;justify-content:center;">
            <div style="display:flex;gap:10px;margin-bottom:20px;">
              <span style="width:14px;height:14px;border-radius:50%;background:#ef4444;"></span>
              <span style="width:14px;height:14px;border-radius:50%;background:#f59e0b;"></span>
              <span style="width:14px;height:14px;border-radius:50%;background:#10b981;"></span>
            </div>
            <pre style="font-family:'JetBrains Mono',monospace;font-size:29px;line-height:1.55;color:#7ee8ff;white-space:pre-wrap;word-break:break-word;">${esc(rawCode)}</pre>
          </div>
          ${cap ? `<div id="${id}-cap" class="clip" data-start="0.2" data-duration="${Math.max(0.4, dur - 0.2).toFixed(2)}" style="margin-top:18px;padding:20px 24px;border-radius:18px;background:${accent}1a;border:1.5px solid ${accent}55;font-size:28px;font-weight:700;color:#e2e8f0;">${cap}</div>` : ""}
        </div>
        ${bottomDeck}
      `;
      animScript = `tl.fromTo("#${id}-code", { y: 24, scale: 0.96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.3)" }, 0.06);`;
    }
  }
  // 7. CTA OUTRO — Full-height Hero Showcase + Recap Chips + Pulsing CTA Card
  else if (scene.scene_type === "cta_outro") {
    const handle = esc(p.handle || "Follow for More Tech Tips");
    const outroBg = crispFb || imgSrc;
    const stageBlock = buildDeviceShowcase(`${episodeTitle} ${heading}`, accent, iconKind, heroFb || explicitImg || plateFb || imgSrc, id, false)
      .replace('height:460px;', 'height:470px;');
    bodyHtml = `
      ${outroBg ? `<div class="hf-bg-photo"><img src="${outroBg}" alt="" /></div>` : ""}
      <div class="hf-scrim"></div><div class="hf-glow"></div><div class="hf-glow-bottom"></div><div class="hf-grid"></div>
      <div class="hf-safe" style="justify-content:space-between;text-align:center;">
        <div>
          ${headerBlock}
        </div>
        ${stageBlock}
        <div id="${id}-tags" class="clip" data-start="0.1" data-duration="${Math.max(0.4, dur - 0.1).toFixed(2)}" style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin:18px 0;">
          ${tags.map((t) => `<span style="padding:10px 18px;border-radius:999px;background:rgba(12,18,34,0.9);border:1.5px solid ${accent}66;font-family:'JetBrains Mono',monospace;font-size:20px;font-weight:800;color:${accent};" data-layout-ignore="true">${esc(t)}</span>`).join("")}
        </div>
        <div id="${id}-cta" class="clip" data-start="0.15" data-duration="${Math.max(0.4, dur - 0.15).toFixed(2)}" style="width:100%;padding:32px 30px;border-radius:30px;background:rgba(10,15,30,0.92);border:1.5px solid rgba(255,255,255,0.2);box-shadow:0 28px 70px rgba(0,0,0,0.75);">
          <div class="hf-h1" style="font-size:54px;margin-bottom:20px;">${heading}</div>
          <div id="${id}-btn" style="display:inline-flex;align-items:center;gap:14px;padding:18px 38px;border-radius:999px;background:linear-gradient(90deg,${accent},#3b82f6);color:#040814;font-size:30px;font-weight:900;box-shadow:0 0 38px ${accent}77;">
            ${renderTopicIcon("youtube", "#040814", 28)}
            <span>${handle}</span>
          </div>
        </div>
      </div>
      ${bottomDeck}
    `;
    animScript = `
      tl.fromTo("#${id}-stage", { y: 24, scale: 0.94 }, { y: 0, scale: 1, duration: 0.5, ease: "back.out(1.4)" }, 0);
      tl.fromTo("#${id}-cta", { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, 0.15);
      tl.fromTo("#${id}-btn", { scale: 0.92 }, { scale: 1.05, duration: 0.35, ease: "back.out(2)" }, 0.8);
    `;
    extraSfx.push({ file: "sparkle.mp3", offset: 0.35, vol: 0.32 });
  }
  // 8. MEDIA CLIP / DEFAULT
  else {
    bodyHtml = `
      ${imgSrc ? `<div class="hf-bg-photo"><img src="${imgSrc}" alt="" /></div>` : ""}
      <div class="hf-scrim"></div><div class="hf-glow"></div><div class="hf-glow-bottom"></div><div class="hf-grid"></div>
      <div class="hf-safe" style="justify-content:space-between;">
        <div>
          ${headerBlock}
          <div class="hf-h1">${heading}</div>
        </div>
        ${
          explicitVid
            ? `<div class="hf-photo-stage" style="flex:1;margin-bottom:20px;"><video id="${id}-video" src="${explicitVid}" class="clip" data-start="0" data-duration="${dur}" muted></video></div>`
            : imgSrc
              ? `<div id="${id}-img" class="hf-photo-stage clip" data-start="0" data-duration="${dur}" style="flex:1;margin-bottom:20px;"><img src="${imgSrc}" alt="" /></div>`
              : buildDeviceShowcase(`${episodeTitle} ${heading}`, accent, iconKind, null, id).replace('height:490px;', 'flex:1;margin-bottom:20px;').replace('height:460px;', 'flex:1;margin-bottom:20px;')
        }
      </div>
      ${bottomDeck}
    `;
    animScript = imgSrc && !explicitVid
      ? `tl.fromTo("#${id}-img", { scale: 0.96, opacity: 0.7 }, { scale: 1.03, opacity: 1, duration: ${dur}, ease: "power1.out" }, 0);`
      : "";
  }

  const themeSkin = buildThemeOverlayAndCss(theme);
  return {
    extraSfx,
    html: `<template>
  <style>${EDITORIAL_FONTS_IMPORT}${baseSceneHead(bg, accent, text)}${themeSkin.extraCss}</style>
  <div id="root" data-composition-id="${id}" data-width="1080" data-height="1920">
    ${themeSkin.overlay}
    ${bodyHtml}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${animScript}
    ${buildEqTweens(id, dur)}
    window.__timelines = window.__timelines || {};
    window.__timelines["${id}"] = tl;
    tl.seek(0);
  </script>
</template>`,
  };
}

function buildThemeOverlayAndCss(theme) {
  const s = theme?.style || "dark_tech";
  const accent = theme?.accent || "#00d4ff";
  if (s === "cyber_hud") {
    return {
      overlay: `<div style="position:absolute;inset:0;background-image:repeating-linear-gradient(0deg,rgba(34,255,136,0.04) 0px,rgba(34,255,136,0.04) 1px,transparent 1px,transparent 4px);pointer-events:none;z-index:3;"></div>
        <div style="position:absolute;inset:44px;border:1.5px solid ${accent}44;pointer-events:none;z-index:4;"></div>`,
      extraCss: `.hf-pill,.hf-step-num{border-radius:4px !important;border-color:${accent}aa !important;background:rgba(4,12,16,0.92) !important;}
        .hf-h1{font-family:'JetBrains Mono','Inter',monospace !important;letter-spacing:-0.04em !important;text-transform:uppercase;}`,
    };
  }
  if (s === "swiss_blueprint") {
    return {
      overlay: `<div style="position:absolute;inset:0;background-image:linear-gradient(rgba(56,189,248,0.1) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,0.1) 1px,transparent 1px);background-size:48px 48px;pointer-events:none;z-index:3;"></div>`,
      extraCss: `.hf-pill,.hf-step-num{border-radius:4px !important;background:rgba(10,25,49,0.94) !important;border:1.5px solid ${accent} !important;}
        .hf-h1{font-family:'Inter',sans-serif !important;font-weight:900 !important;letter-spacing:-0.04em !important;}`,
    };
  }
  if (s === "kinetic_noir") {
    return {
      overlay: `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 24%,${accent}22 0%,transparent 56%),radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,0.82) 100%);pointer-events:none;z-index:3;"></div>`,
      extraCss: `.hf-pill,.hf-step-num{border-radius:6px !important;background:rgba(18,18,22,0.92) !important;border-color:${accent}88 !important;}
        .hf-h1{font-family:'Playfair Display',Georgia,serif !important;font-style:italic;letter-spacing:-0.02em !important;}`,
    };
  }
  if (s === "gradient_pop") {
    return {
      overlay: `<div style="position:absolute;inset:0;background:radial-gradient(circle at 18% 18%,rgba(255,77,141,0.28) 0%,transparent 48%),radial-gradient(circle at 84% 78%,rgba(56,189,248,0.26) 0%,transparent 52%);pointer-events:none;z-index:3;"></div>`,
      extraCss: `.hf-pill,.hf-step-num{background:rgba(28,14,62,0.88) !important;border:1.5px solid ${accent}aa !important;}`,
    };
  }
  return { overlay: "", extraCss: "" };
}

function buildCaptionsHtml(captions, theme) {
  const items = captions?.items || [];
  const groups = [];

  items.forEach((item) => {
    const start = item.start_ms / 1000;
    const end = Math.max(start + 0.25, item.end_ms / 1000);
    const words =
      Array.isArray(item.words) && item.words.length > 0
        ? item.words.map((w) => ({
            t: w.text || w.word || "",
            s: w.start_ms / 1000,
            e: w.end_ms / 1000,
          }))
        : (() => {
            const raw = String(item.text || "").trim().split(/\s+/).filter(Boolean);
            const step = (end - start) / Math.max(1, raw.length);
            return raw.map((t, i) => ({
              t,
              s: Number((start + i * step).toFixed(3)),
              e: Number((start + (i + 1) * step).toFixed(3)),
            }));
          })();

    for (let i = 0; i < words.length; i += 4) {
      const slice = words.slice(i, i + 4);
      groups.push({
        start: slice[0].s,
        end: Math.max(slice[0].s + 0.25, slice[slice.length - 1].e + 0.08),
        words: slice,
      });
    }
  });

  const capBg = theme?.captionBg || "#111111";
  const capText = theme?.captionText || "#FFFFFF";
  const capHl = theme?.captionHighlight || "#FF2A2A";
  const capRadius = theme?.captionRadius || "8px";
  return `<template>
  <style>
    ${EDITORIAL_FONTS_IMPORT}
    #root {
      position: absolute;
      inset: 0;
      pointer-events: none;
      font-family: "Inter", "Montserrat", sans-serif;
    }
    .cap-band {
      position: absolute;
      left: 72px;
      top: 1320px;
      width: 936px;
      height: 120px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: visible;
    }
    .cap-group {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      display: inline-flex;
      flex-wrap: nowrap;
      justify-content: center;
      align-items: center;
      white-space: nowrap;
      gap: 14px;
      padding: 14px 28px;
      border-radius: ${capRadius};
      background: ${capBg};
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.38);
      font-size: 40px;
      font-weight: 800;
      letter-spacing: -0.015em;
      line-height: 1.15;
      color: ${capText};
      opacity: 0;
      visibility: hidden;
      overflow: visible;
    }
    .cap-w {
      display: inline-block;
      padding: 0 2px;
      color: ${capText};
    }
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
    <div id="cap-band" class="cap-band" data-layout-allow-safe-zone="true"></div>
  </div>
  <script>
    const GROUPS = ${JSON.stringify(groups)};
    const band = document.getElementById("cap-band");
    const tl = gsap.timeline({ paused: true });
    GROUPS.forEach((g, gi) => {
      const div = document.createElement("div");
      div.id = "cap-g-" + gi;
      div.className = "cap-group";
      const spans = g.words.map((w) => {
        const sp = document.createElement("span");
        sp.className = "cap-w";
        sp.textContent = w.t;
        div.appendChild(sp);
        return { sp, w };
      });
      band.appendChild(div);
      tl.set(div, { visibility: "visible" }, g.start);
      tl.fromTo(div, { opacity: 0, y: 12, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.14, ease: "power4.out" }, g.start);
      spans.forEach(({ sp, w }) => {
        tl.to(sp, { color: "${capHl}", scale: 1.06, duration: 0.06, ease: "power2.out" }, w.s);
        tl.to(sp, { color: "${capText}", scale: 1.0, duration: 0.08, ease: "power2.out" }, w.e);
      });
      tl.to(div, { opacity: 0, y: -6, duration: 0.1, ease: "power2.in" }, Math.max(g.start + 0.05, g.end - 0.1));
      tl.set(div, { opacity: 0, visibility: "hidden" }, g.end);
    });
    window.__timelines = window.__timelines || {};
    window.__timelines["captions"] = tl;
    tl.seek(0);
  </script>
</template>`;
}

export function buildHyperFramesEpisode(payload, projectRoot, outProjectDir) {
  fs.mkdirSync(path.join(outProjectDir, "compositions"), { recursive: true });
  fs.mkdirSync(path.join(outProjectDir, "assets", "sfx"), { recursive: true });

  const sfxFiles = [
    "whoosh-short.mp3",
    "whoosh.mp3",
    "whoosh-cinematic.mp3",
    "impact-bass-1.mp3",
    "pop.mp3",
    "click-soft.mp3",
    "click.mp3",
    "ping.mp3",
    "sparkle.mp3",
  ];
  for (const sfx of sfxFiles) {
    const src = path.join(SFX_DIR, sfx);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(outProjectDir, "assets", "sfx", sfx));
    }
  }

  const scenes = payload.scenes || [];
  const totalMs = Math.max(
    payload.narration?.duration_ms || 0,
    ...scenes.map((s) => s.narration_segment?.end_ms || 0),
    5000
  );
  const totalDur = Number((totalMs / 1000).toFixed(3));
  const theme = resolveEpisodeTheme(payload);

  const sceneHosts = [];
  const sfxTags = [];
  let sfxCounter = 0;

  scenes.forEach((scene, idx) => {
    const id = `scene-${scene.scene_number || idx + 1}`;
    const start = Number(((scene.narration_segment?.start_ms || 0) / 1000).toFixed(3));
    const end = Number(((scene.narration_segment?.end_ms || start * 1000 + 3000) / 1000).toFixed(3));
    const dur = Number(Math.max(0.5, end - start).toFixed(3));

    const stagedMedia = (scene.assets || [])
      .map((a) => {
        const resolved = resolveAsset(projectRoot, payload.job_id, a.staged_filename);
        const rel = stageFile(
          resolved,
          path.join(outProjectDir, "assets"),
          `${id}-${path.basename(a.staged_filename)}`
        );
        return rel ? { type: a.type, src: rel } : null;
      })
      .filter(Boolean);

    const sceneText = `${scene.props?.heading || ""} ${scene.props?.subheading || ""} ${scene.props?.code || ""} ${scene.props?.label || ""}`;
    const fallbackMedia = resolveDomainVisuals(
      projectRoot,
      payload.job_id,
      payload.title || "",
      sceneText,
      scene.scene_type,
      path.join(outProjectDir, "assets"),
      id
    );

    const built = buildSceneHtml(
      scene,
      idx,
      scenes.length,
      theme,
      stagedMedia,
      fallbackMedia,
      payload.title || ""
    );
    fs.writeFileSync(path.join(outProjectDir, "compositions", `${id}.html`), built.html, "utf8");

    sceneHosts.push(
      `<div id="${id}" class="scene-host" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${start}" data-duration="${dur}" data-track-index="0" data-track-kind="graphics" data-width="1080" data-height="1920"></div>`
    );

    if (idx === 0) {
      sfxTags.push(
        `<audio id="sfx-impact-0" src="assets/sfx/impact-bass-1.mp3" data-start="0.03" data-duration="0.9" data-track-index="4" data-volume="0.36"></audio>`
      );
    } else {
      const whooshTake = idx % 2 === 1 ? "whoosh-short.mp3" : "whoosh.mp3";
      sfxTags.push(
        `<audio id="sfx-whoosh-${idx}" src="assets/sfx/${whooshTake}" data-start="${Math.max(0, start - 0.04).toFixed(3)}" data-duration="0.55" data-track-index="3" data-volume="0.32"></audio>`
      );
    }

    for (const sfx of built.extraSfx) {
      const absStart = Number((start + sfx.offset).toFixed(3));
      const track = sfxCounter % 2 === 0 ? 6 : 7;
      sfxTags.push(
        `<audio id="sfx-act-${sfxCounter++}" src="assets/sfx/${sfx.file}" data-start="${absStart}" data-track-index="${track}" data-volume="${sfx.vol}"></audio>`
      );
    }
  });

  const captionsHtml = buildCaptionsHtml(payload.captions, theme);
  fs.writeFileSync(path.join(outProjectDir, "compositions", "captions.html"), captionsHtml, "utf8");

  const audioTags = [];
  const voRaw = stageFile(
    resolveAsset(projectRoot, payload.job_id, payload.narration?.staged_filename),
    path.join(outProjectDir, "assets"),
    "narration_raw" + path.extname(payload.narration?.staged_filename || ".mp3")
  );
  let voSrc = voRaw;
  if (voRaw) {
    const rawAbs = path.join(outProjectDir, voRaw);
    const masterRel = "assets/narration_master.m4a";
    const masterAbs = path.join(outProjectDir, masterRel);
    try {
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-i",
          rawAbs,
          "-af",
          "highpass=f=75,lowshelf=f=160:g=2.5,equalizer=f=2800:t=q:w=1.5:g=-2,highshelf=f=9000:g=2,acompressor=threshold=-18dB:ratio=3:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=7",
          "-ar",
          "48000",
          "-c:a",
          "aac",
          "-b:a",
          "256k",
          masterAbs,
        ],
        { stdio: "ignore" }
      );
      if (fs.existsSync(masterAbs)) voSrc = masterRel;
    } catch {}
    audioTags.push(
      `<audio id="vo-main" src="${voSrc}" data-start="0" data-duration="${totalDur}" data-track-index="2" data-volume="1.0"></audio>`
    );
  }

  const bgmRaw = stageFile(
    resolveAsset(projectRoot, payload.job_id, payload.bgm?.staged_filename),
    path.join(outProjectDir, "assets"),
    "bgm_raw" + path.extname(payload.bgm?.staged_filename || ".mp3")
  );
  if (bgmRaw) {
    const bgmAbs = path.join(outProjectDir, bgmRaw);
    const bgmLoopRel = "assets/bgm_loop.m4a";
    const bgmLoopAbs = path.join(outProjectDir, bgmLoopRel);
    let bgmSrc = bgmRaw;
    try {
      const fadeStart = Math.max(0.5, totalDur - 1.5).toFixed(2);
      execFileSync(
        "ffmpeg",
        [
          "-y",
          "-stream_loop",
          "-1",
          "-i",
          bgmAbs,
          "-t",
          String(totalDur),
          "-af",
          `lowpass=f=500,afade=out:st=${fadeStart}:d=1.5`,
          "-ar",
          "48000",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          bgmLoopAbs,
        ],
        { stdio: "ignore" }
      );
      if (fs.existsSync(bgmLoopAbs)) bgmSrc = bgmLoopRel;
    } catch {}
    const vol = Math.min(0.12, payload.bgm?.ducked_volume ?? payload.bgm?.volume ?? 0.08);
    audioTags.push(
      `<audio id="bgm-main" src="${bgmSrc}" data-start="0" data-duration="${totalDur}" data-track-index="5" data-volume="${vol}"></audio>`
    );
  }

  const rootBg = theme.background || "#05070e";
  const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@600;700;800;900&family=Montserrat:wght@700;800;900&family=Playfair+Display:ital,wght@1,700;1,800&display=swap" rel="stylesheet" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body, #root { width: 1080px; height: 1920px; overflow: hidden; background: ${rootBg}; }
      .scene-host { position: absolute; inset: 0; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${totalDur}" data-width="1080" data-height="1920">
      ${sceneHosts.join("\n      ")}
      <div id="captions" class="scene-host" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${totalDur}" data-track-index="1" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      ${audioTags.join("\n      ")}
      ${sfxTags.join("\n      ")}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
      window.__timelines["main"].seek(0);
    </script>
  </body>
</html>`;

  fs.writeFileSync(path.join(outProjectDir, "index.html"), indexHtml, "utf8");
  fs.writeFileSync(
    path.join(outProjectDir, "hyperframes.json"),
    JSON.stringify({ version: 1 }, null, 2),
    "utf8"
  );
  return { totalDur, outProjectDir };
}
