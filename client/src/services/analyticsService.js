import api from './api';

export const getAnalyticsOverview = async (params = {}) => {
  const response = await api.get('/v1/analytics/overview', { params });
  return response.data;
};

const extractFilenameFromHeader = (dispositionHeader, fallbackFilename) => {
  if (!dispositionHeader) return fallbackFilename;
  const match = dispositionHeader.match(/filename="?([^"]+)"?/i);
  return match?.[1] || fallbackFilename;
};

export const downloadAnalyticsReport = async ({
  format,
  range,
  startDate,
  endDate,
}) => {
  const params = { format, range };
  if (range === 'custom') {
    params.startDate = startDate;
    params.endDate = endDate;
  }

  const response = await api.get('/v1/analytics/export', {
    params,
    responseType: 'blob',
  });

  const fallbackName = `logisticsflow-analytics-report.${format}`;
  const filename = extractFilenameFromHeader(
    response.headers?.['content-disposition'],
    fallbackName
  );

  const mimeType =
    format === 'pdf' ? 'application/pdf' : 'text/csv;charset=utf-8;';
  const blob =
    response.data instanceof Blob
      ? response.data
      : new Blob([response.data], { type: mimeType });

  const objectUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(objectUrl);

  return filename;
};
