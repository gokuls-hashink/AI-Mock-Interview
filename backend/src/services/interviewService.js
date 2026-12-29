
const {
  InterviewSession,
  InterviewAnswer,
  InterviewEvaluation,
} = require("../models");

const {
  generateAndSaveEvaluation,
} = require("./evaluationService");

const fs = require("fs");
const path = require("path");

async function startInterview(learnerId, language = "python") {
  const selectedLanguage = String(language).toLowerCase();

  if (!["python", "java"].includes(selectedLanguage)) {
    throw new Error("Invalid interview language. Choose Python or Java.");
  }

  const interviewType =
    selectedLanguage === "java"
      ? "Java Technical Interview"
      : "Python Technical Interview";

  return InterviewSession.create({
    learnerId: learnerId || null,
    interviewType,
    status: "in_progress",
    durationSeconds: 300,
    startedAt: new Date(),
  });
}

async function getInterview(sessionId) {
  return InterviewSession.findByPk(sessionId, {
    include: [
      { model: InterviewAnswer, as: "answers" },
      { model: InterviewEvaluation, as: "evaluation" },
    ],
  });
}

async function saveAnswer(sessionId, data) {
  const session = await InterviewSession.findByPk(sessionId);

  if (!session) {
    throw new Error("Interview session not found.");
  }

  if (!["started", "in_progress"].includes(session.status)) {
    throw new Error("This interview is no longer active.");
  }

  return InterviewAnswer.create({
    sessionId,
    question: data.question,
    answer: data.answer,
    topic: data.topic || null,
    questionNumber: data.questionNumber,
  });
}

async function endInterview(sessionId) {
  const session = await InterviewSession.findByPk(sessionId);

  if (!session) {
    throw new Error("Interview session not found.");
  }

  const answers = await InterviewAnswer.findAll({
    where: { sessionId },
    order: [["questionNumber", "ASC"]],
  });

  if (answers.length === 0) {
    throw new Error("No saved answers found for this interview.");
  }

  const evaluation = await generateAndSaveEvaluation(sessionId);

  if (session.status !== "completed") {
    const completedAt = new Date();
    const startedAt = new Date(session.startedAt);

    session.status = "completed";
    session.completedAt = completedAt;
    session.durationSeconds = Math.max(
      0,
      Math.round((completedAt.getTime() - startedAt.getTime()) / 1000)
    );

    await session.save();
  }

  return { session, evaluation };
}

// Save recording metadata.
async function uploadRecording(sessionId, file) {
  const session = await InterviewSession.findByPk(sessionId);

  if (!session) {
    throw new Error("Interview session not found.");
  }

  if (!file || !file.path || !fs.existsSync(file.path)) {
    throw new Error("Recording file is missing or unavailable.");
  }

  const fileSize = fs.statSync(file.path).size;

  if (fileSize <= 0) {
    throw new Error("Recording file is empty.");
  }

  const mimeType = String(file.mimetype || "")
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (!["video/webm", "video/mp4"].includes(mimeType)) {
    throw new Error(`Unsupported recording format: ${mimeType}`);
  }

  const newFilePath = path.resolve(file.path);

  // Save the new recording metadata first.
  const oldFilePath = session.recordingPath
    ? path.resolve(session.recordingPath)
    : null;

  session.recordingPath = newFilePath;
  session.recordingMimeType = mimeType;
  session.recordingSize = fileSize;

  await session.save();

  // Remove an older recording only after the new path is saved.
  if (
    oldFilePath &&
    oldFilePath !== newFilePath &&
    fs.existsSync(oldFilePath)
  ) {
    fs.unlinkSync(oldFilePath);
  }

  console.log("Recording saved successfully:", {
    sessionId,
    filePath: newFilePath,
    mimeType,
    fileSize,
  });

  return {
    sessionId: session.id,
    recordingAvailable: true,
    filePath: newFilePath,
    mimeType,
    size: fileSize,
  };
}

// Get recording metadata.
async function getRecording(sessionId) {
  const session = await InterviewSession.findByPk(sessionId);

  if (!session || !session.recordingPath) {
    return null;
  }

  const filePath = path.resolve(session.recordingPath);

  if (!fs.existsSync(filePath)) {
    console.error("Recording path does not exist:", filePath);
    return null;
  }

  const stats = fs.statSync(filePath);

  if (!stats.isFile() || stats.size <= 0) {
    return null;
  }

  return {
    sessionId: session.id,
    recordingAvailable: true,
    mimeType: session.recordingMimeType,
    size: stats.size,
  };
}

// Get recording file for playback/download.
async function getRecordingFilePath(sessionId) {
  const session = await InterviewSession.findByPk(sessionId);

  if (!session || !session.recordingPath) {
    return null;
  }

  const filePath = path.resolve(session.recordingPath);

  if (!fs.existsSync(filePath)) {
    console.error("Recording file not found:", filePath);
    return null;
  }

  const stats = fs.statSync(filePath);

  if (!stats.isFile() || stats.size <= 0) {
    console.error("Recording file is empty or invalid:", filePath);
    return null;
  }

  const extension =
    session.recordingMimeType === "video/mp4" ? ".mp4" : ".webm";

  return {
    filePath,
    fileName: `interview-${session.id}${extension}`,
    mimeType: session.recordingMimeType || "video/webm",
    size: stats.size,
  };
}

module.exports = {
  startInterview,
  getInterview,
  saveAnswer,
  endInterview,
  uploadRecording,
  getRecording,
  getRecordingFilePath,
};
