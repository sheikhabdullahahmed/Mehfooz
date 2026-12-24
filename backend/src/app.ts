import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { adminRouter } from "./routes/admin.js";
import { appRouter } from "./routes/app.js";
import { authRouter } from "./routes/auth.js";
import { consoleRouter } from "./routes/console.js";
import { healthRouter } from "./routes/health.js";
import { appRequestsRouter } from "./routes/appRequests.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { jsonOnly } from "./middleware/security.js";

export const app = express();

// Next.js ya Caddy isi machine se request aage bhejta hai: asli IP un ke header se.
app.set("trust proxy", "loopback");
app.disable("x-powered-by");

app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json());

app.use("/api", jsonOnly);

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/app", appRequestsRouter);
app.use("/api/console", consoleRouter);
app.use("/api/app", appRouter);

app.use(notFound);
app.use(errorHandler);
