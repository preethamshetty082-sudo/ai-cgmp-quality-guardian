import "dotenv/config";
import express from "express";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import app, { initializeDatabaseOnce } from "./server.ts";

const PORT = Number(process.env.PORT) || 3000;

async function startLocalServer() {
  await initializeDatabaseOnce();

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI-cGMP Quality Guardian server running at http://0.0.0.0:${PORT}`);
  });
}

startLocalServer().catch((err) => {
  console.error("Fatal server startup error:", err);
});
