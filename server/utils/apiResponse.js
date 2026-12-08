export const sendSuccess = (
  res,
  { statusCode = 200, message = 'Success', data = null, extra = {} } = {}
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    ...(data !== null && { data }),
    ...extra,
  });
};

export const sendError = (
  res,
  { statusCode = 500, message = 'Internal server error', details = null } = {}
) => {
  return res.status(statusCode).json({
    success: false,
    status: 'error',
    message,
    ...(details && { details }),
  });
};
