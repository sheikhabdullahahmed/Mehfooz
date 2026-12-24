import type { ErrorRequestHandler, RequestHandler } from "express";
import { env } from "../config/env.js";
import { HttpError } from "../lib/http.js";

export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
};

// Sirf hamare HttpError aur Express ke apne 4xx (jaise kharab JSON) ka status aage jata hai.
// Baqi sab, maslan Supabase ya database ki ghalti, user ke liye 500 hai.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError || err.expose === true) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({
    error: env.NODE_ENV === "production" ? "Something went wrong. Please try again." : err.message,
  });
};
