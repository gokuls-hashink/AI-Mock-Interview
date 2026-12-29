
const {
  InterviewSession,
  InterviewAnswer,
  InterviewEvaluation,
} = require("../models");

const {
  evaluateInterview,
} = require("../lib/gemini/geminiEvaluator");

async function generateAndSaveEvaluation(sessionId) {
  // Return this session's existing evaluation if it was already generated.
  const existingEvaluation = await InterviewEvaluation.findOne({
    where: { sessionId },
  });

  if (existingEvaluation) {
    return existingEvaluation;
  }

  // Retrieve this interview session and its saved answers.
  const session = await InterviewSession.findByPk(sessionId, {
    include: [
      {
        model: InterviewAnswer,
        as: "answers",
        required: false,
      },
    ],
  });

  if (!session) {
    throw new Error("Interview session not found.");
  }

  const answers = session.answers || [];

  if (answers.length === 0) {
    throw new Error("No saved answers are available for evaluation.");
  }

  // Identify the interview language.
  const language = session.interviewType
    ?.toLowerCase()
    .includes("java")
    ? "java"
    : "python";

  // Evaluate using language-specific criteria.
  const result = await evaluateInterview(answers, language);

  if (
    !result ||
    typeof result.overallScore !== "number" ||
    !Array.isArray(result.topicScores)
  ) {
    throw new Error("Gemini returned an invalid evaluation.");
  }

  // Save the result against this specific session.
  const savedEvaluation = await InterviewEvaluation.create({
    sessionId,
    overallScore: result.overallScore,
    topicScores: result.topicScores,
    strengths: result.strengths || [],
    improvements: result.improvements || [],
    recommendations: result.recommendations || [],
    feedback: result.feedback || "",
  });

  return savedEvaluation;
}

async function getEvaluation(sessionId) {
  return InterviewEvaluation.findOne({
    where: { sessionId },
  });
}

module.exports = {
  generateAndSaveEvaluation,
  getEvaluation,
};
