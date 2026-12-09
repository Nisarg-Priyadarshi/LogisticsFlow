import {
  getUserDetailsById,
  listUsersWithStats,
  updateUserAccountRole,
  updateUserAccountStatus,
  updateUserDetails,
} from '../services/userService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getUsers = async (req, res, next) => {
  try {
    const data = await listUsersWithStats(req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Users retrieved successfully',
      data,
    });
  } catch (error) {
    return next(error);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await getUserDetailsById(req.params.userId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'User retrieved successfully',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const user = await updateUserDetails(
      req.params.userId,
      req.body || {},
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'User updated successfully',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateUserStatus = async (req, res, next) => {
  try {
    const user = await updateUserAccountStatus(
      req.params.userId,
      req.body?.isActive,
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: `User account ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const user = await updateUserAccountRole(
      req.params.userId,
      req.body?.role,
      req.user
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'User role updated successfully',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};
