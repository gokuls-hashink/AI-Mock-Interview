
const dashboardService = require("../services/dashboardService");

async function getDashboard(req, res, next) {
  try {
    const learnerId = req.query.learnerId || "test-learner-001";

    const dashboard = await dashboardService.getDashboardData(learnerId);

    res.status(200).json({
      success: true,
      data: dashboard,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDashboard,
};
