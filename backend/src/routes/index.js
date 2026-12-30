
const express = require("express");
const router = express.Router();

const liveRoutes = require("./liveRoutes");
const interviewRoutes = require("./interviewRoutes");
const evaluationRoutes = require("./evaluationRoutes");
const dashboardRoutes = require("./dashboardRoutes");
const interviewConfigurationRoutes = require("./interviewConfigurationRoutes");

router.use("/interviews", interviewRoutes);
router.use("/evaluations", evaluationRoutes);
router.use("/live", liveRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/interview-configurations", interviewConfigurationRoutes);

module.exports = router;
