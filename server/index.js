import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { isGeminiConfigured } from "./geminiClient.js";
import { createNewRun, getOrCreateRun, resetRun } from "./sessionStore.js";
import { buildMeta, processTutorTurn } from "./tutorEngine.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");
const ENV_PATH = path.join(ROOT_DIR, ".env");

if (fs.existsSync(ENV_PATH)) {
  dotenv.config({ path: ENV_PATH });
}

export function handleHealth(_req, res) {
  const geminiReady = isGeminiConfigured();
  res.json({
    ok: true,
    mode: geminiReady ? "gemini" : "fallback",
    fallbackReason: geminiReady ? null : "No API key configured"
  });
}

export function handleSession(req, res) {
  const previousSessionId = req.body?.previousSessionId;
  const run = previousSessionId ? resetRun(previousSessionId) : createNewRun();
  const geminiReady = isGeminiConfigured();
  res.json({
    sessionId: run.sessionId,
    meta: buildMeta(
      run,
      geminiReady ? "gemini" : "fallback",
      geminiReady ? null : "No API key configured"
    )
  });
}

export async function handleTutor(req, res) {
  try {
    const { sessionId, message, requestShowSolution } = req.body || {};
    const run = getOrCreateRun(sessionId);
    const outcome = await processTutorTurn(run, {
      message: typeof message === "string" ? message : "",
      requestShowSolution: Boolean(requestShowSolution)
    });
    res.status(outcome.status).json(outcome.body);
  } catch {
    res.status(500).json({
      error: "An unexpected error occurred while processing the tutoring turn."
    });
  }
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: "32kb" }));

  // Handle malformed JSON bodies cleanly instead of emitting HTML stack traces
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON request body." });
    }
    return next(err);
  });

  app.get("/api/health", handleHealth);
  app.post("/api/session", handleSession);
  app.post("/api/tutor", handleTutor);

  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      res.sendFile(path.join(DIST_DIR, "index.html"));
    });
  } else {
    app.get("/", (_req, res) => {
      res.status(200).json({
        ok: true,
        message:
          "Index API server is running. Build the frontend with `npm run build` or run Vite via `npm run dev`."
      });
    });
  }

  return app;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  const port = Number(process.env.PORT) || 3001;
  const app = createApp();
  const server = app.listen(port, () => {
    const mode = isGeminiConfigured() ? "Gemini AI" : "Rule-based fallback";
    console.log(`Index tutor server listening on http://localhost:${port} (${mode})`);
  });

  // Prevent keep-alive connections from keeping the process alive on shutdown
  server.keepAliveTimeout = 5000;
  server.headersTimeout = 6000;

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use.`);
      process.exit(1);
    }
    console.error("Server error:", err.message);
    process.exit(1);
  });

  const shutdown = () => {
    server.closeAllConnections?.();
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 1000).unref();
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
