import { app } from "./app.js";
import { env } from "./config/env.js";
import { closeDb } from "./prisma/db.js";
import { startEngine } from "./services/engine.js";

const server = app.listen(env.PORT, () => {
  console.log(`Backend running on http://localhost:${env.PORT}`);
});

const stopEngine = startEngine();

async function shutdown() {
  stopEngine();
  server.close();
  await closeDb();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
