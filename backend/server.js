const app = require("./app");
const { port } = require("./src/config/env");
const { sequelize, connectDatabase } = require("./src/config/database");

// Load models and associations
require("./src/models");

async function startServer() {
  try {
    await connectDatabase();

    // Create missing tables during development.
    await sequelize.sync();

    console.log("Database tables synchronized.");

    const server = app.listen(port, () => {
      console.log(`TeachGrid Mock Interview API running on port ${port}`);
      console.log(`Health: http://localhost:${port}/api/health`);
    });

    const shutdown = async () => {
      console.log("Shutting down server...");

      server.close(async () => {
        await sequelize.close();
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Unable to start backend:", error);
    process.exit(1);
  }
}

startServer();