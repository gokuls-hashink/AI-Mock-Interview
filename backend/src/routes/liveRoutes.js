
const express = require("express");
const router = express.Router();

const liveController = require("../controllers/liveController");

router.post("/token", liveController.getLiveToken);

module.exports = router;
