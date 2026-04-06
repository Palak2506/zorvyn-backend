const { User } = require("../models/user.model");
const { generateToken } = require("../utils/jwt");
const { sendSuccess, sendError } = require("../utils/response");

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) return sendError(res, "An account with this email already exists.", 409);

    const user = await User.create({ name, email, password, role });
    const token = generateToken(user._id);

    return sendSuccess(res, { user, token }, "Account created successfully.", 201);
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // select("+password") because password has select: false in schema
    const user = await User.findOne({ email }).select("+password");
    if (!user) return sendError(res, "Invalid email or password.", 401);
    if (!user.isActive) return sendError(res, "Account deactivated. Contact an admin.", 403);

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return sendError(res, "Invalid email or password.", 401);

    const token = generateToken(user._id);
    user.password = undefined; // Don't send password back

    return sendSuccess(res, { user, token }, "Login successful.");
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  return sendSuccess(res, { user: req.user }, "Profile fetched successfully.");
};

module.exports = { register, login, getMe };