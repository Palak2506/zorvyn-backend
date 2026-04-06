const { Record } = require("../models/record.model");
const { sendSuccess, sendError, sendPaginated } = require("../utils/response");

// POST /api/records
const createRecord = async (req, res, next) => {
  try {
    const { amount, type, category, date, notes } = req.body;

    const record = await Record.create({
      amount,
      type,
      category,
      date: date || new Date(),
      notes,
      createdBy: req.user._id,
    });

    await record.populate("createdBy", "name email role");
    return sendSuccess(res, { record }, "Record created successfully.", 201);
  } catch (err) {
    next(err);
  }
};

// GET /api/records
const getRecords = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.type) filter.type = req.query.type;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) filter.notes = { $regex: req.query.search, $options: "i" };

    if (req.query.startDate || req.query.endDate) {
      filter.date = {};
      if (req.query.startDate) filter.date.$gte = new Date(req.query.startDate);
      if (req.query.endDate) filter.date.$lte = new Date(req.query.endDate);
    }

    if (req.query.minAmount || req.query.maxAmount) {
      filter.amount = {};
      if (req.query.minAmount) filter.amount.$gte = parseFloat(req.query.minAmount);
      if (req.query.maxAmount) filter.amount.$lte = parseFloat(req.query.maxAmount);
    }

    const sortField = req.query.sortBy || "date";
    const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;

    const [records, total] = await Promise.all([
      Record.find(filter)
        .populate("createdBy", "name email")
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit),
      Record.countDocuments(filter),
    ]);

    return sendPaginated(res, records, { total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// GET /api/records/:id
const getRecordById = async (req, res, next) => {
  try {
    const record = await Record.findById(req.params.id).populate("createdBy", "name email");
    if (!record) return sendError(res, "Record not found.", 404);
    return sendSuccess(res, { record });
  } catch (err) {
    next(err);
  }
};

// PUT /api/records/:id
const updateRecord = async (req, res, next) => {
  try {
    const { amount, type, category, date, notes } = req.body;

    const record = await Record.findByIdAndUpdate(
      req.params.id,
      { amount, type, category, date, notes },
      { new: true, runValidators: true }
    ).populate("createdBy", "name email");

    if (!record) return sendError(res, "Record not found.", 404);
    return sendSuccess(res, { record }, "Record updated successfully.");
  } catch (err) {
    next(err);
  }
};

// DELETE /api/records/:id  (soft delete)
const deleteRecord = async (req, res, next) => {
  try {
    const record = await Record.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );

    if (!record) return sendError(res, "Record not found.", 404);
    return sendSuccess(res, null, "Record deleted successfully.");
  } catch (err) {
    next(err);
  }
};

module.exports = { createRecord, getRecords, getRecordById, updateRecord, deleteRecord };