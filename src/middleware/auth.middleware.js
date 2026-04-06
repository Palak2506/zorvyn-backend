const jwt = require("jsonwebtoken");
const { User } = require("../models/user.model");
const { sendError } = require("../utils/response");

// Verifies JWT token and attaches user to request
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return sendError(res, "Authentication required. Please provide a Bearer token.", 401);
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) return sendError(res, "User no longer exists.", 401);
    if (!user.isActive) return sendError(res, "Your account has been deactivated.", 403);

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError") return sendError(res, "Invalid token.", 401);
    if (err.name === "TokenExpiredError") return sendError(res, "Token expired. Please log in again.", 401);
    next(err);
  }
};

// Checks if the logged-in user has one of the allowed roles
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) return sendError(res, "Authentication required.", 401);

    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        `Access denied. Required: ${allowedRoles.join(", ")}. You are: ${req.user.role}.`,
        403
      );
    }

    next();
  };
};

module.exports = { authenticate, authorize };