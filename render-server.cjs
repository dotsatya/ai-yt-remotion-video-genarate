require("dotenv").config();
const http = require("http");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const PORT = 3010;
if (!process.env.RENDER_API_TOKEN) {
  throw new Error("RENDER_API_TOKEN is missing from .env");
}
const PROJECT_DIR = __dirname;
const DATA_FILE = path.join(PROJECT_DIR, "scene-data.json");
const OUTPUT_DIR = path.join(PROJECT_DIR, "out");
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const server = http.createServer((req, res) => {
    const token = req.headers.authorization;

  if (token !== `Bearer ${process.env.RENDER_API_TOKEN}`) {
    res.writeHead(401);
    return res.end("Unauthorized");
  }
  if (req.method !== "POST" || (req.url !== "/render" && req.url !== "/render-hyperframes")) {
    res.writeHead(404);
    return res.end("Not found");
  }

  let body = "";

  req.on("data", chunk => {
    body += chunk;

    if (body.length > 1024 * 1024) {
      req.destroy();
    }
  });

  req.on("end", () => {
    try {
      const data = JSON.parse(body);

      // HyperFrames Episode Render Route (for n8n daily/3x-weekly Shorts automation)
      if (req.url === "/render-hyperframes" || data.renderer === "hyperframes") {
        const jobSlug = data.job_id || `ep-${data.episode_id || Date.now()}`;
        const propsFile = path.join(OUTPUT_DIR, `${jobSlug}-props.json`);
        const outputFile = path.join(OUTPUT_DIR, `${jobSlug}-hyperframes.mp4`);
        fs.writeFileSync(propsFile, JSON.stringify(data, null, 2));

        execFile(
          process.execPath,
          [
            path.join(PROJECT_DIR, "hyperframes-pipeline", "render-episode.mjs"),
            propsFile,
            outputFile,
          ],
          { cwd: PROJECT_DIR },
          (error, stdout, stderr) => {
            if (error || !fs.existsSync(outputFile)) {
              console.error("HyperFrames render failed:", error?.message);
              console.error("STDOUT:", stdout);
              console.error("STDERR:", stderr);
              res.writeHead(500);
              return res.end("HyperFrames rendering failed");
            }
            console.log("HyperFrames render completed:", outputFile);
            res.writeHead(200, { "Content-Type": "application/json" });
            return res.end(
              JSON.stringify({
                success: true,
                renderer: "hyperframes",
                output: outputFile,
                size: fs.statSync(outputFile).size,
              })
            );
          }
        );
        return;
      }

      if (
        data.scene_number !== 3 ||
        !data.remotion_props ||
        data.composition_id !== "ModularArchitecture"
      ) {
        res.writeHead(400);
        return res.end("Invalid Scene 3 data");
      }

      const sceneData = {
        episode_id: data.episode_id,
        scene_number: data.scene_number,
        ...data.remotion_props,
        duration_seconds: data.duration_seconds
      };

      fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(sceneData, null, 2)
      );

      const outputFile = path.join(
        OUTPUT_DIR,
        `episode-${data.episode_id}-scene-${data.scene_number}.mp4`
      );

  execFile(
  process.execPath,
  [
    path.join(PROJECT_DIR, "node_modules", "@remotion", "cli", "remotion-cli.js"),
    "render",
    "ModularArchitecture",
    outputFile
  ],
  { cwd: PROJECT_DIR },
  (error, stdout, stderr) => {
    if (error) {
      console.error("Remotion render failed:", error.message);
      console.error("STDOUT:", stdout);
      console.error("STDERR:", stderr);

      res.writeHead(500);
      return res.end("Rendering failed");
    }

    if (!fs.existsSync(outputFile)) {
      console.error("Render command completed, but output file is missing.");

      res.writeHead(500);
      return res.end("Output video was not created");
    }

    console.log("Render completed:", outputFile);

    res.writeHead(200, {
      "Content-Type": "application/json"
    });

    res.end(JSON.stringify({
      success: true,
      output: outputFile,
      size: fs.statSync(outputFile).size
    }));
  }
);
    } catch (error) {
      res.writeHead(400);
      res.end("Invalid JSON: " + error.message);
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Remotion render server running on port ${PORT}`);
});
