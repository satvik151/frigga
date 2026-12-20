const asyncHandler = require('../utils/asyncHandler');
const dashboardService = require('../services/dashboardService');

const getDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboardSummary(req.user._id, req.query.month);
  res.status(200).json(data);
});

module.exports = { getDashboard };
