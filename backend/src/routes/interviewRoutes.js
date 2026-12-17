const express = require("express");
const router = express.Router();

const interviewController = require("../controllers/interviewController");

router.post("/start", interviewController.startInterview);

router.get("/:sessionId", interviewController.getInterview);

router.post("/:sessionId/answers", interviewController.saveAnswer);

router.patch("/:sessionId/end", interviewController.endInterview);

module.exports = router;