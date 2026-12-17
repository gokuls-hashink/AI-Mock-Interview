const cors = require("cors");
const { frontendUrl } = require("./env");

const corsOptions = {
  origin: frontendUrl,
  methods: ["GET", "POST", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

module.exports = cors(corsOptions);