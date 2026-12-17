
const express = require("express");
const router = express.Router();

const liveRoutes = require("./liveRoutes");
const interviewRoutes = require("./interviewRoutes");
const evaluationRoutes = require("./evaluationRoutes");
const dashboardRoutes = require("./dashboardRoutes");

router.use("/interviews", interviewRoutes);
router.use("/evaluations", evaluationRoutes);
router.use("/live", liveRoutes);
router.use("/dashboard", dashboardRoutes);

module.exports = router;
