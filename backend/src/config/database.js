const { Sequelize } = require("sequelize");
const { database } = require("./env");

const sequelize = new Sequelize(
  database.name,
  database.username,
  database.password,
  {
    host: database.host,
    port: database.port,
    dialect: "postgres",
    logging: false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

async function connectDatabase() {
  try {
    await sequelize.authenticate();
    console.log("PostgreSQL database connected successfully.");
  } catch (error) {
    console.error("Database connection failed:", error.message);
    throw error;
  }
}

module.exports = { sequelize, connectDatabase };