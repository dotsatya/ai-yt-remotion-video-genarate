# AI-YouTube-Remotion

Automated end-to-end YouTube Shorts & explainer video production pipeline combining **n8n**, **Google Gemini**, **Supabase**, **Kokoro TTS / WhisperX**, **HyperFrames**, and **Remotion**.

---

## Project File & Folder Structure

```text
AI-YouTube-Remotion/
├── .env                                 # Environment variables (RENDER_API_TOKEN, PORT, EPISODE_RENDERER, etc.)
├── .gitignore
├── .prettierrc
├── eslint.config.mjs                    # ESLint flat config
├── package.json                         # Root Node dependencies & scripts (Remotion, GSAP, Three.js, Tailwind)
├── package-lock.json
├── remotion.config.ts                   # Remotion CLI / bundler configuration
├── tsconfig.json                        # TypeScript configuration
├── skills-lock.json                     # Installed agent skills lockfile
├── README.md
│
├── generated-renderer-api.cjs           # Primary Episode & Render API server (port 3011) used by n8n
├── render-server.cjs                    # Legacy/scene Render HTTP server (port 3010)
├── render-server.backup.cjs             # Backup of render-server.cjs
├── episode-validator.cjs                # Payload, job_id, and filename validation helpers
├── kokoro-batch.mjs                     # Batch TTS narration generator (Kokoro ONNX)
├── whisper-words.py                     # Word-level timestamp extraction (Whisper / WhisperX)
├── scene-data.json                      # Sample/active Scene 3 data payload
├── n8n-workflow-AntiGravityYTAuto.json  # Exported 32-node n8n workflow ("AntiGravity YouTube Automation")
│
├── src/                                 # Root Remotion project source
│   ├── index.ts                         # Remotion entry point
│   ├── Root.tsx                         # Composition registrations
│   ├── Composition.tsx                  # Base Remotion composition
│   ├── ModularArchitecture.tsx          # Modular architecture scene composition
│   ├── generated/
│   │   └── GeneratedScene.tsx           # Dynamically generated scene component
│   └── episode/                         # Reusable ShortEpisode Remotion components
│       ├── ShortEpisode.tsx
│       ├── SceneRegistry.tsx
│       ├── TopicVisuals.tsx
│       ├── assets.ts
│       ├── audio.ts
│       ├── timing.ts
│       ├── types.ts
│       └── sample-episode.json
│
├── generated-renderer/                  # Sandboxed Dockerized Remotion renderer
│   ├── Dockerfile
│   ├── docker-compose.yml               # Isolated container (network_mode: none, read_only, 2GB RAM)
│   ├── package.json
│   ├── package-lock.json
│   ├── episode-props.json
│   ├── scene-props.json
│   ├── props/                           # Staged per-job render props JSONs
│   └── src/                             # Sandboxed Remotion source (mirrors src/episode + GeneratedScene.tsx)
│       ├── index.ts
│       ├── Root.tsx
│       ├── GeneratedScene.tsx
│       ├── GeneratedScene.test-backup.tsx
│       └── episode/
│           ├── ShortEpisode.tsx
│           ├── SceneRegistry.tsx
│           ├── TopicVisuals.tsx
│           ├── assets.ts
│           ├── audio.ts
│           ├── timing.ts
│           ├── types.ts
│           └── sample-episode.json
│
├── hyperframes-pipeline/                # HyperFrames HTML-to-video episode builder & renderer
│   ├── build-episode.mjs                # Generates HTML compositions, captions, and hyperframes.json
│   ├── render-episode.mjs               # Builds & renders a job to MP4 via `hyperframes render`
│   ├── test-ep152-props.json            # Sample episode props (ep 152)
│   ├── test-ep154-props.json            # Sample episode props (ep 154)
│   ├── sfx/                             # Shared sound effects library (chime, click, glitch, whoosh, etc.)
│   ├── stock-assets/                    # Reusable stock imagery
│   └── work/                            # Generated per-job HyperFrames workspaces
│       ├── ep-101-sample/
│       ├── ep-152-short/
│       ├── ep-154-short/
│       └── ep-156-short/
│
└── public/                              # Public static assets served to Remotion/HyperFrames
    └── jobs/                            # Per-job staged audio (narration, bgm, sfx) and visual assets
        ├── ep-1-short/
        ├── ep-101-sample/
        ├── ep-106-short/ ... ep-156-short/
        └── ep-2-short/ ... ep-96-short/
```

> Note: Tooling directories (`.agents/`, `.claude/`), build/render outputs (`out/`, `.remotion/`), and `node_modules/` are omitted from the tree above.

---

## Key Components

1. **Episode & Render API (`generated-renderer-api.cjs`, port `3011`)**
   - `POST /api/episodes/prepare-audio` — Generates TTS narration (`kokoro-batch.mjs`), extracts word-level timestamps (`whisper-words.py`), and prepares BGM/audio in `public/jobs/<job_id>/`.
   - `POST /api/episodes/stage-visuals` — Saves generated hero/detail visuals into `public/jobs/<job_id>/`.
   - `POST /api/episodes/render` — Queues an episode render job using either **HyperFrames** (`hyperframes-pipeline/render-episode.mjs`, default) or the sandboxed Docker **Remotion** renderer (`generated-renderer/`).
   - `GET /api/episodes/render/:job_id` & `GET /api/episodes/render/:job_id/video` — Polls job status and serves the final MP4.

2. **HyperFrames Pipeline (`hyperframes-pipeline/`)**
   - `build-episode.mjs` converts normalized episode props + audio timings into multi-scene HTML compositions (`compositions/scene-*.html`, `captions.html`, `hyperframes.json`, `index.html`) using the **Editorial Paper-Collage & Halftone** visual system:
     - **Typography:** Google Fonts (`Anton`, `Montserrat`, `Playfair Display Italic`, `Inter`).
     - **Backgrounds:** Alternating warm newsprint paper (`#EFECE6`) with halftone/diagonal texture and crimson brick (`#C4161C`) with floating dust specks.
     - **Data-Driven Motion Graphics:** Purpose-built GSAP animations for `title_hook`, `concept_cards`/`items`, `comparison`/`comparison_split` (VS cards + animated bars + verdict banner), `stat_callout` (SVG progress ring + performance bar), and `cta_outro` *(set `theme.style = "dark_tech"` to use the legacy dark mode)*.
     - **Captions:** Centered `#111111` dark-pill subtitles with `#FF2A2A` active-word highlighting.
   - `render-episode.mjs` invokes `hyperframes render` at 30 FPS to produce the final MP4.

3. **Remotion Studio & Sandboxed Renderer (`src/` & `generated-renderer/`)**
   - `src/` powers local Remotion Studio previewing (`npm run dev`) and composition development.
   - `generated-renderer/` runs Remotion inside a locked-down Docker container (`network_mode: none`, `read_only: true`, dropped capabilities) for safe automated rendering.

4. **n8n Automation (`n8n-workflow-AntiGravityYTAuto.json`)**
   - A 32-node n8n workflow (**AntiGravity YouTube Automation**) that handles optional content-calendar generation, script writing, fact-checking, scene-by-scene planning, Gemini image generation, audio staging, async render polling, MP4 saving, and Supabase status updates.

---

## Quick Start & Commands

**Install Dependencies**

```bash
npm install
```

**Start Remotion Studio Preview**

```bash
npm run dev
```

**Start the Episode Render API (Port 3011)**

```bash
node generated-renderer-api.cjs
```

**Render a HyperFrames Episode Directly**

```bash
node hyperframes-pipeline/render-episode.mjs hyperframes-pipeline/test-ep154-props.json
```

**Render a Remotion Scene**

```bash
npm run render:scene
```

**Lint & Typecheck**

```bash
npm run lint
```

---

## Cloud Deployment & 24/7 Automation

- **Why not Vercel for rendering?** Video rendering requires headless Chromium, FFmpeg, Kokoro ONNX, and Whisper (`whisper-words.py`), which exceed serverless size/timeout limits and require persistent disk access.
- **Recommended Hybrid Architecture:**
  - **Vercel:** Host the `AI-YouTube-Content-Planner` web dashboard.
  - **Cloud VPS (Docker + PM2):** Run `generated-renderer-api.cjs` (port `3011`) and `n8n` 24/7.
- **Auto-Posting to YouTube:** Add an n8n **YouTube (`Upload Video`)** node (using YouTube Data API v3 OAuth2) right after `Save Final Short MP4` to publish directly or schedule via `publish_at`.
