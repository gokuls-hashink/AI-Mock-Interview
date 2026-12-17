const interviewService = require("../services/interviewService");

async function startInterview(req, res, next) {
  try {
    const { learnerId } = req.body;

    const session = await interviewService.startInterview(learnerId);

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

module.exports = {
  startInterview,
  getInterview,
  saveAnswer,
  endInterview,
};