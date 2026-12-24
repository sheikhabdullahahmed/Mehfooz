import { Router } from "express";
import { pingDb } from "../prisma/db.js";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  let database: "ok" | "error" = "ok";
  let databaseError: string | undefined;

  try {
    await pingDb();
  } catch (err) {
    database = "error";
    databaseError = err instanceof Error ? err.message : String(err);
  }

  res.status(database === "ok" ? 200 : 503).json({
    status: database === "ok" ? "ok" : "degraded",
    database,
    ...(databaseError && { databaseError }),
    timestamp: new Date().toISOString(),
  });
});
