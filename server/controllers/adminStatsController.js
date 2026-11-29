
import { getAdminSalesStats } from '../services/adminStatsService.js';

export async function handleGetAdminSalesStats(req, res, next) {
  try {
    const stats = await getAdminSalesStats();

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    return next(error);
  }
}
