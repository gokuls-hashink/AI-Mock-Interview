
const interviewService = require("../services/interviewService");

const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Recording storage directory
const recordingDirectory = path.join(
  __dirname,
  "../../uploads/interview-recordings"
);

if (!fs.existsSync(recordingDirectory)) {
  fs.mkdirSync(recordingDirectory, { recursive: true });
}

// Multer configuration

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, recordingDirectory);
  },

  filename: (req, file, cb) => {
    const mimeType = file.mimetype
      .split(";")[0]
      .trim()
      .toLowerCase();

    const extension = mimeType === "video/mp4"
      ? ".mp4"
      : ".webm";

    const uniqueName = `${crypto.randomUUID()}${extension}`;

    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,

  limits: {
    fileSize: 200 * 1024 * 1024,
  },

  fileFilter: (req, file, cb) => {
    const mimeType = file.mimetype
      .split(";")[0]
      .trim()
      .toLowerCase();

    const allowedTypes = [
      "video/webm",
      "video/mp4",
    ];

    console.log("Recording MIME type received:", file.mimetype);

    if (allowedTypes.includes(mimeType)) {
      cb(null, true);
    } else {
      cb(
        new Error(`Unsupported recording format: ${file.mimetype}`)
      );
    }
  },
});

const recordingUpload = upload.single("recording");


async function startInterview(req, res, next) {
  try {
    const { learnerId, language = "python" } = req.body;

    const session = await interviewService.startInterview(
      learnerId,
      language
    );

    res.status(201).json({
      success: true,
      message: "Interview started successfully.",
      data: session,
    });
  } catch (error) {
    next(error);
  }
}

async function getInterview(req, res, next) {
  try {
    const session = await interviewService.getInterview(
      req.params.sessionId
    );

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Interview session not found.",
      });
    }

    res.status(200).json({
      success: true,
      data: session,
    });
  } catch (error) {
    next(error);
  }
}

async function saveAnswer(req, res, next) {
  try {
    const answer = await interviewService.saveAnswer(
      req.params.sessionId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Answer saved successfully.",
      data: answer,
    });
  } catch (error) {
    next(error);
  }
}

async function endInterview(req, res, next) {
  try {
    const session = await interviewService.endInterview(
      req.params.sessionId
    );

    res.status(200).json({
      success: true,
      message: "Interview completed successfully.",
      data: session,
    });
  } catch (error) {
    next(error);
  }
}

// Upload interview recording
async function uploadRecording(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please provide an interview recording.",
      });
    }

    const recording = await interviewService.uploadRecording(
      req.params.sessionId,
      req.file
    );

    res.status(201).json({
      success: true,
      message: "Interview recording uploaded successfully.",
      data: recording,
    });
  } catch (error) {
    // Remove the uploaded file if database storage fails.
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    next(error);
  }
}

// Get recording metadata
async function getRecording(req, res, next) {
  try {
    const recording = await interviewService.getRecording(
      req.params.sessionId
    );

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: "No recording found for this interview.",
      });
    }

    res.status(200).json({
      success: true,
      data: recording,
    });
  } catch (error) {
    next(error);
  }
}

// Download interview recording
async function downloadRecording(req, res, next) {
  try {
    const recording = await interviewService.getRecordingFilePath(
      req.params.sessionId
    );

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: "Interview recording not found or empty.",
      });
    }

    res.setHeader("Content-Type", recording.mimeType);
    res.setHeader("Content-Length", recording.size);
    res.setHeader("Accept-Ranges", "bytes");

    return res.sendFile(recording.filePath, (error) => {
      if (error && !res.headersSent) {
        next(error);
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  startInterview,
  getInterview,
  saveAnswer,
  endInterview,
  recordingUpload,
  uploadRecording,
  getRecording,
  downloadRecording,
};
