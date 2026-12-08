import { getDashboardStatsForUser } from '../services/dashboardService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await getDashboardStatsForUser(req.user);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Dashboard statistics retrieved successfully',
      data: stats,
    });
  } catch (error) {
    return next(error);
  }
};
