import { getAnalyticsReport } from '../services/analyticsService.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  buildAnalyticsCsvReport,
  buildAnalyticsPdfReport,
} from '../utils/reportExportUtils.js';

export const getAnalyticsOverview = async (req, res, next) => {
  try {
    const report = await getAnalyticsReport(req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Analytics report retrieved successfully',
      data: report,
    });
  } catch (error) {
    return next(error);
  }
};

export const exportAnalyticsReport = async (req, res, next) => {
  try {
    const format =
      typeof req.query.format === 'string'
        ? req.query.format.trim().toLowerCase()
        : '';

    if (format !== 'csv' && format !== 'pdf') {
      throw new ApiError(400, 'Export format must be either "csv" or "pdf".');
    }

    const report = await getAnalyticsReport(req.query);
    const fileSlug = `logisticsflow-analytics-${report.dateRange.startDate}-to-${report.dateRange.endDate}`;

    if (format === 'csv') {
      const csvContent = buildAnalyticsCsvReport(report);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${fileSlug}.csv"`
      );
      return res.status(200).send(csvContent);
    }

    const pdfBuffer = buildAnalyticsPdfReport(report);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${fileSlug}.pdf"`
    );
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.status(200).send(pdfBuffer);
  } catch (error) {
    return next(error);
  }
};
