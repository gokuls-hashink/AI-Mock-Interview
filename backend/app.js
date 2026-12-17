const express = require("express");
const helmet = require("helmet");
const corsMiddleware = require("./src/config/cors");
const apiRoutes = require("./src/routes");

const app = express();

app.use(helmet());
app.use(corsMiddleware);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "TeachGrid Mock Interview API is running.",
  });
});

// API routes
app.use("/api", apiRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error(error);

  res.status(500).json({
    success: false,
    message: error.message || "Internal server error.",
  });
});

module.exports = app;