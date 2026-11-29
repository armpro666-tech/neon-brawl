// scripts/server.mjs — a tiny static file server for local testing.
// ES modules cannot load from file:// (CORS), so the playtest and the
// screenshot scripts serve the entry over http://127.0.0.1 instead.
// The game itself needs no server: it runs from any static host.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

export function startServer(root) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const fp = path.join(root, url === "/" ? "game/index.html" : url);
    if (!fp.startsWith(root)) { res.writeHead(403); res.end(); return; }
    fs.readFile(fp, (err, data) => {
      if (err) { res.writeHead(404); res.end("not found"); return; }
      res.writeHead(200, { "Content-Type": MIME[path.extname(fp)] || "application/octet-stream" });
      res.end(data);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

export function stopServer(server) {
  return new Promise((resolve) => server.close(() => resolve()));
}

// A request is "external" unless it stays on the local test server.
export function isExternal(url) {
  if (url.startsWith("file://") || url.startsWith("data:") || url.startsWith("blob:")) return false;
  if (url.startsWith("http://127.0.0.1:") || url.startsWith("http://localhost:")) return false;
  return true;
}
