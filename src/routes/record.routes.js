const router = require("express").Router();
const { body, query } = require("express-validator");
const { authenticate, authorize } = require("../middleware/auth.middleware");
const { validate } = require("../middleware/validate.middleware");
const {
  createRecord, getRecords, getRecordById, updateRecord, deleteRecord,
} = require("../controllers/record.controller");

const VALID_TYPES = ["income", "expense"];
const VALID_CATEGORIES = [
  "salary", "freelance", "investment", "rent", "utilities",
  "food", "transport", "healthcare", "entertainment", "education", "other",
];

const recordBodyValidators = [
  body("amount").notEmpty().isFloat({ gt: 0 }).withMessage("Amount must be a positive number"),
  body("type").notEmpty().isIn(VALID_TYPES).withMessage("Type must be income or expense"),
  body("category").notEmpty().isIn(VALID_CATEGORIES).withMessage("Invalid category"),
  body("date").optional().isISO8601().withMessage("Date must be a valid ISO date"),
  body("notes").optional().isString().isLength({ max: 500 }).withMessage("Notes too long"),
];

const listQueryValidators = [
  query("type").optional().isIn(VALID_TYPES),
  query("category").optional().isIn(VALID_CATEGORIES),
  query("startDate").optional().isISO8601(),
  query("endDate").optional().isISO8601(),
  query("minAmount").optional().isFloat({ gt: 0 }),
  query("maxAmount").optional().isFloat({ gt: 0 }),
  query("page").optional().isInt({ min: 1 }),
  query("limit").optional().isInt({ min: 1, max: 100 }),
  query("sortBy").optional().isIn(["date", "amount", "createdAt"]),
  query("sortOrder").optional().isIn(["asc", "desc"]),
];

router.use(authenticate);

// Read — all roles
router.get("/", authorize("viewer", "analyst", "admin"), listQueryValidators, validate, getRecords);
router.get("/:id", authorize("viewer", "analyst", "admin"), getRecordById);

// Write — admin only
router.post("/", authorize("admin"), recordBodyValidators, validate, createRecord);
router.put("/:id", authorize("admin"), recordBodyValidators, validate, updateRecord);
router.delete("/:id", authorize("admin"), deleteRecord);

module.exports = router;