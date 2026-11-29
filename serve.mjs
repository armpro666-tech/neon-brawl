// Serve game/ on http://localhost:8080 for local play (like the kit starter).
//   node serve.mjs
import { startServer } from "./scripts/server.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const { port } = await startServer(root);
console.log(`Neon Brawl at http://127.0.0.1:${port}/game/index.html`);
