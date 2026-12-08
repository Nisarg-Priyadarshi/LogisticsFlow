import { sendError } from '../utils/apiResponse.js';

export const createPlaceholderRouterHandler = (moduleName) => (req, res) => {
  return sendError(res, {
    statusCode: 501,
    message: `${moduleName} endpoints are not implemented yet.`,
  });
};
