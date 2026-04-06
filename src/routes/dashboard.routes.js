const router = require("express").Router();
const { query } = require("express-validator");
const { authenticate, authorize } = require("../middleware/auth.middleware");
const { validate } = require("../middleware/validate.middleware");
const {
  getSummary, getCategoryBreakdown, getTrends, getRecentActivity,
} = require("../controllers/dashboard.controller");

const dateRangeValidators = [
  query("startDate").optional().isISO8601().withMessage("Invalid startDate"),
  query("endDate").optional().isISO8601().withMessage("Invalid endDate"),
];

router.use(authenticate);

// All roles
router.get("/summary", authorize("viewer", "analyst", "admin"), dateRangeValidators, validate, getSummary);
router.get("/recent", authorize("viewer", "analyst", "admin"), validate, getRecentActivity);

// Analyst + Admin only
router.get("/category-breakdown", authorize("analyst", "admin"), [
  ...dateRangeValidators,
  query("type").optional().isIn(["income", "expense"]),
  validate,
], getCategoryBreakdown);

router.get("/trends", authorize("analyst", "admin"), [
  ...dateRangeValidators,
  query("period").optional().isIn(["daily", "weekly", "monthly"]),
  validate,
], getTrends);

module.exports = router;