const { User, ROLES } = require("../models/user.model");
const { sendSuccess, sendError, sendPaginated } = require("../utils/response");

// GET /api/users
const getAllUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === "true";

    const [users, total] = await Promise.all([
      User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments(filter),
    ]);

    return sendPaginated(res, users, { total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/:id
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, "User not found.", 404);
    return sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/users/:id/role
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!ROLES.includes(role)) {
      return sendError(res, `Invalid role. Must be one of: ${ROLES.join(", ")}`, 400);
    }
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, "You cannot change your own role.", 400);
    }

    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true });
    if (!user) return sendError(res, "User not found.", 404);

    return sendSuccess(res, { user }, "Role updated successfully.");
  } catch (err) {
    next(err);
  }
};

// PATCH /api/users/:id/status
const updateUserStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") return sendError(res, "isActive must be a boolean.", 400);
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, "You cannot deactivate your own account.", 400);
    }

    const user = await User.findByIdAndUpdate(req.params.id, { isActive }, { new: true });
    if (!user) return sendError(res, "User not found.", 404);

    return sendSuccess(res, { user }, `User ${isActive ? "activated" : "deactivated"} successfully.`);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/users/:id
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, "You cannot delete your own account.", 400);
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return sendError(res, "User not found.", 404);

    return sendSuccess(res, null, "User deleted successfully.");
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllUsers, getUserById, updateUserRole, updateUserStatus, deleteUser };