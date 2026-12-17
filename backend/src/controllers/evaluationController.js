
const evaluationService = require("../services/evaluationService");

async function getEvaluation(req, res, next) {
  try {
    const { sessionId } = req.params;

    const evaluation = await evaluationService.getEvaluation(sessionId);

    if (!evaluation) {
      return res.status(404).json({
        success: false,
        message: "Evaluation is not available yet.",
      });
    }

    return res.status(200).json({
      success: true,
      data: evaluation,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getEvaluation,
};
