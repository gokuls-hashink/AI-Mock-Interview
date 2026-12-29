
const express = require("express");
const router = express.Router();

const interviewController = require("../controllers/interviewController");

// Recording upload: Multer middleware MUST run before the controller.
router.post(
  "/:sessionId/recording",
  interviewController.recordingUpload,
  interviewController.uploadRecording
);

// Get recording metadata.
router.get(
  "/:sessionId/recording",
  interviewController.getRecording
);

// Download recording.
router.get(
  "/:sessionId/recording/download",
  interviewController.downloadRecording
);

// Interview routes.
router.post("/start", interviewController.startInterview);

router.get("/:sessionId", interviewController.getInterview);

router.post("/:sessionId/answers", interviewController.saveAnswer);

router.patch("/:sessionId/end", interviewController.endInterview);

module.exports = router;
