
const {
  InterviewSession,
  InterviewEvaluation,
} = require("../models");

async function getDashboardData(learnerId) {
  const where = {
    status: "completed",
  };

  if (learnerId) {
    where.learnerId = learnerId;
  }

  const sessions = await InterviewSession.findAll({
    where,
    include: [
      {
        model: InterviewEvaluation,
        as: "evaluation",
        required: false,
      },
    ],
    order: [["completedAt", "DESC"]],
  });

  const totalInterviews = sessions.length;

  const evaluatedSessions = sessions.filter(
    (session) => session.evaluation
  );

  const averageScore =
    evaluatedSessions.length > 0
      ? Math.round(
          evaluatedSessions.reduce(
            (total, session) =>
              total + Number(session.evaluation.overallScore || 0),
            0
          ) / evaluatedSessions.length
        )
      : 0;

  const totalPracticeSeconds = sessions.reduce(
    (total, session) =>
      total + Number(session.durationSeconds || 0),
    0
  );

  const hours = Math.floor(totalPracticeSeconds / 3600);
  const minutes = Math.floor((totalPracticeSeconds % 3600) / 60);

  const practiceTime =
    hours > 0
      ? `${hours}h ${minutes}m`
      : `${minutes}m`;

  const recentInterviews = sessions.slice(0, 5).map((session) => ({
    sessionId: session.id,
    date: session.completedAt,
    interview: session.interviewType,
    durationSeconds: session.durationSeconds,
    score: session.evaluation
      ? session.evaluation.overallScore
      : null,
    status: session.status,
  }));

  return {
    totalInterviews,
    averageScore,
    practiceTime,
    totalPracticeSeconds,
    recentInterviews,
  };
}

module.exports = {
  getDashboardData,
};
