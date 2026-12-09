import { Assignment, Driver, User } from '../models/index.js';
import { validateObjectId } from './driverAccessService.js';
import ApiError from '../utils/ApiError.js';
import { USER_ROLES } from '../utils/constants.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;
const ALLOWED_SORT_FIELDS = ['createdAt', 'name', 'email', 'role', 'isActive'];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const validateName = (name) => {
  if (typeof name !== 'string' || !name.trim()) {
    throw new ApiError(400, 'Full name is required.');
  }
  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 100) {
    throw new ApiError(400, 'Name must be between 2 and 100 characters.');
  }
  return trimmed;
};

const validateEmail = (email) => {
  if (typeof email !== 'string' || !email.trim()) {
    throw new ApiError(400, 'Email address is required.');
  }
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }
  return normalized;
};

const validatePhone = (phone) => {
  if (typeof phone !== 'string' || !phone.trim()) {
    throw new ApiError(400, 'Phone number is required.');
  }
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '').length;
  if (!PHONE_REGEX.test(trimmed) || digits < 7 || digits > 15) {
    throw new ApiError(
      400,
      'Phone number must be valid and contain 7 to 15 digits.'
    );
  }
  return trimmed;
};

const validateRole = (role) => {
  if (typeof role !== 'string' || !USER_ROLES.includes(role.trim())) {
    throw new ApiError(
      400,
      `Role must be one of: ${USER_ROLES.join(', ')}.`
    );
  }
  return role.trim();
};

const formatUserRecord = (userDoc, driverProfile = null) => {
  const plain =
    typeof userDoc.toJSON === 'function' ? userDoc.toJSON() : { ...userDoc };
  delete plain.passwordHash;

  return {
    _id: plain._id.toString(),
    name: plain.name,
    email: plain.email,
    phone: plain.phone,
    role: plain.role,
    isActive: Boolean(plain.isActive),
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
    driverProfile: driverProfile
      ? {
          _id: driverProfile._id.toString(),
          licenseNumber: driverProfile.licenseNumber,
          vehicleType: driverProfile.vehicleType,
          vehicleNumber: driverProfile.vehicleNumber,
          availability: driverProfile.availability,
        }
      : null,
  };
};

const assertAdminAccountGuards = async ({
  targetUser,
  actingAdmin,
  nextRole,
  nextIsActive,
}) => {
  const isSelf = targetUser._id.toString() === actingAdmin._id.toString();

  if (isSelf && nextIsActive === false) {
    throw new ApiError(
      409,
      'You cannot deactivate your own administrator account.'
    );
  }

  if (isSelf && nextRole !== targetUser.role) {
    throw new ApiError(
      409,
      'You cannot change your own administrator role.'
    );
  }

  const wasActiveAdmin =
    targetUser.role === 'admin' && Boolean(targetUser.isActive);
  const remainsActiveAdmin =
    nextRole === 'admin' && Boolean(nextIsActive);

  if (wasActiveAdmin && !remainsActiveAdmin) {
    const otherActiveAdmins = await User.countDocuments({
      role: 'admin',
      isActive: true,
      _id: { $ne: targetUser._id },
    });
    if (otherActiveAdmins === 0) {
      throw new ApiError(
        409,
        'Cannot deactivate or demote the last active Administrator account.'
      );
    }
  }
};

const assertRoleTransitionSafety = async (targetUser, nextRole) => {
  if (nextRole === targetUser.role) return;

  if (targetUser.role === 'driver' && nextRole !== 'driver') {
    const driver = await Driver.findOne({ userId: targetUser._id })
      .select('_id')
      .lean();
    if (driver) {
      const hasOpenAssignment = await Assignment.exists({
        driverId: driver._id,
        assignmentStatus: { $in: ['assigned', 'accepted'] },
      });
      if (hasOpenAssignment) {
        throw new ApiError(
          409,
          'Cannot change role while this driver has active delivery assignments.'
        );
      }
    }
  }

  if (nextRole === 'driver') {
    const existingDriverProfile = await Driver.exists({
      userId: targetUser._id,
    });
    if (!existingDriverProfile) {
      throw new ApiError(
        400,
        'To assign the Driver role without a linked vehicle/license profile, please create the driver through Driver Management.'
      );
    }
  }
};

export const listUsersWithStats = async (query = {}) => {
  const filter = {};

  if (query.role && query.role !== 'all') {
    if (!USER_ROLES.includes(query.role)) {
      throw new ApiError(400, 'Invalid role filter.');
    }
    filter.role = query.role;
  }

  if (query.status && query.status !== 'all') {
    if (query.status === 'active') {
      filter.isActive = true;
    } else if (query.status === 'inactive') {
      filter.isActive = false;
    } else {
      throw new ApiError(400, 'Status filter must be all, active, or inactive.');
    }
  }

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const sortBy = ALLOWED_SORT_FIELDS.includes(query.sortBy)
    ? query.sortBy
    : 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  const sortObj = { [sortBy]: sortOrder, _id: sortOrder };

  const [users, summaryAgg] = await Promise.all([
    User.find(filter).select('-passwordHash').sort(sortObj).lean(),
    User.aggregate([
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          activeUsers: { $sum: { $cond: ['$isActive', 1, 0] } },
          inactiveUsers: { $sum: { $cond: ['$isActive', 0, 1] } },
          admins: { $sum: { $cond: [{ $eq: ['$role', 'admin'] }, 1, 0] } },
          managers: { $sum: { $cond: [{ $eq: ['$role', 'manager'] }, 1, 0] } },
          drivers: { $sum: { $cond: [{ $eq: ['$role', 'driver'] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const userIds = users.map((u) => u._id);
  const driverProfiles = userIds.length
    ? await Driver.find({ userId: { $in: userIds } })
        .select('userId licenseNumber vehicleType vehicleNumber availability')
        .lean()
    : [];

  const driverByUserMap = new Map(
    driverProfiles.map((d) => [d.userId.toString(), d])
  );

  const rawSummary = summaryAgg?.[0] || {};
  const summary = {
    totalUsers: rawSummary.totalUsers || 0,
    activeUsers: rawSummary.activeUsers || 0,
    inactiveUsers: rawSummary.inactiveUsers || 0,
    byRole: {
      admin: rawSummary.admins || 0,
      manager: rawSummary.managers || 0,
      driver: rawSummary.drivers || 0,
    },
  };

  return {
    users: users.map((u) =>
      formatUserRecord(u, driverByUserMap.get(u._id.toString()) || null)
    ),
    summary,
  };
};

export const getUserDetailsById = async (userId) => {
  validateObjectId(userId, 'userId');

  const user = await User.findById(userId).select('-passwordHash').lean();
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const driverProfile = await Driver.findOne({ userId: user._id })
    .select('licenseNumber vehicleType vehicleNumber availability')
    .lean();

  return formatUserRecord(user, driverProfile);
};

export const updateUserDetails = async (userId, payload, actingAdmin) => {
  validateObjectId(userId, 'userId');

  const user = await User.findById(userId).select('-passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (payload?.name !== undefined) {
    user.name = validateName(payload.name);
  }

  if (payload?.email !== undefined) {
    const nextEmail = validateEmail(payload.email);
    if (nextEmail !== user.email) {
      const duplicate = await User.exists({
        email: nextEmail,
        _id: { $ne: user._id },
      });
      if (duplicate) {
        throw new ApiError(409, 'A user with this email address already exists.');
      }
      user.email = nextEmail;
    }
  }

  if (payload?.phone !== undefined) {
    user.phone = validatePhone(payload.phone);
  }

  const nextRole =
    payload?.role !== undefined ? validateRole(payload.role) : user.role;
  const nextIsActive =
    payload?.isActive !== undefined
      ? Boolean(payload.isActive)
      : Boolean(user.isActive);

  await assertAdminAccountGuards({
    targetUser: user,
    actingAdmin,
    nextRole,
    nextIsActive,
  });

  await assertRoleTransitionSafety(user, nextRole);

  user.role = nextRole;
  user.isActive = nextIsActive;
  await user.save();

  if (!user.isActive) {
    await Driver.updateOne(
      { userId: user._id, isLocationSharingEnabled: true },
      { $set: { isLocationSharingEnabled: false } }
    );
  }

  const driverProfile = await Driver.findOne({ userId: user._id })
    .select('licenseNumber vehicleType vehicleNumber availability')
    .lean();

  return formatUserRecord(user, driverProfile);
};

export const updateUserAccountStatus = async (userId, isActiveInput, actingAdmin) => {
  validateObjectId(userId, 'userId');

  if (typeof isActiveInput !== 'boolean') {
    throw new ApiError(400, 'isActive must be a boolean value.');
  }

  const user = await User.findById(userId).select('-passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  await assertAdminAccountGuards({
    targetUser: user,
    actingAdmin,
    nextRole: user.role,
    nextIsActive: isActiveInput,
  });

  user.isActive = isActiveInput;
  await user.save();

  if (!user.isActive) {
    await Driver.updateOne(
      { userId: user._id, isLocationSharingEnabled: true },
      { $set: { isLocationSharingEnabled: false } }
    );
  }

  const driverProfile = await Driver.findOne({ userId: user._id })
    .select('licenseNumber vehicleType vehicleNumber availability')
    .lean();

  return formatUserRecord(user, driverProfile);
};

export const updateUserAccountRole = async (userId, roleInput, actingAdmin) => {
  validateObjectId(userId, 'userId');
  const nextRole = validateRole(roleInput);

  const user = await User.findById(userId).select('-passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  await assertAdminAccountGuards({
    targetUser: user,
    actingAdmin,
    nextRole,
    nextIsActive: user.isActive,
  });

  await assertRoleTransitionSafety(user, nextRole);

  user.role = nextRole;
  await user.save();

  const driverProfile = await Driver.findOne({ userId: user._id })
    .select('licenseNumber vehicleType vehicleNumber availability')
    .lean();

  return formatUserRecord(user, driverProfile);
};
