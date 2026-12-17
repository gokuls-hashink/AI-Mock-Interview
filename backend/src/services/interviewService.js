
const {
  InterviewSession,
  InterviewAnswer,
} = require("../models");

const {
  generateAndSaveEvaluation,
} = require("./evaluationService");

async function startInterview(learnerId) {
  const session = await InterviewSession.create({
    learnerId: learnerId || null,
    interviewType: "Python Technical Interview",
    status: "in_progress",
    durationSeconds: 300,
    startedAt: new Date(),
  });

  return session;
}

async function getInterview(sessionId) {
  return InterviewSession.findByPk(sessionId, {
    include: [
      {
        model: InterviewAnswer,
        as: "answers",
      },
      {
        model: require("../models").InterviewEvaluation,
        as: "evaluation",
      },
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

  const answer = await InterviewAnswer.create({
    sessionId,
    question: data.question,
    answer: data.answer,
    topic: data.topic || null,
    questionNumber: data.questionNumber,
  });

  return answer;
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

  // Generate or retrieve this session's evaluation.
  const evaluation = await generateAndSaveEvaluation(sessionId);

  // Calculate actual interview duration only once.
  if (session.status !== "completed") {
    const completedAt = new Date();
    const startedAt = new Date(session.startedAt);

    const durationSeconds = Math.max(
      0,
      Math.round((completedAt.getTime() - startedAt.getTime()) / 1000)
    );

    session.status = "completed";
    session.completedAt = completedAt;
    session.durationSeconds = durationSeconds;

    await session.save();
  }

  return {
    session,
    evaluation,
  };
}

module.exports = {
  startInterview,
  getInterview,
  saveAnswer,
  endInterview,
};
