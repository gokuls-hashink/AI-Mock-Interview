const express = require("express");
const router = express.Router();

const { InterviewEvaluation } = require("../models");

router.get("/:sessionId", async (req, res, next) => {
  try {
    const evaluation = await InterviewEvaluation.findOne({
      where: {
        sessionId: req.params.sessionId,
      },
    });

    if (!evaluation) {
      return res.status(404).json({
        success: false,
        message: "Evaluation is not available yet.",
      });
    }

    res.status(200).json({
      success: true,
      data: evaluation,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;