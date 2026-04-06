const { Record } = require("../models/record.model");
const { sendSuccess } = require("../utils/response");

// Helper: builds a date filter from query params
const buildDateFilter = (startDate, endDate) => {
  if (!startDate && !endDate) return {};
  const filter = { date: {} };
  if (startDate) filter.date.$gte = new Date(startDate);
  if (endDate) filter.date.$lte = new Date(endDate);
  return filter;
};

// GET /api/dashboard/summary
const getSummary = async (req, res, next) => {
  try {
    const dateFilter = buildDateFilter(req.query.startDate, req.query.endDate);

    const [summary] = await Record.aggregate([
      { $match: { isDeleted: false, ...dateFilter } },
      {
        $group: {
          _id: null,
          totalIncome: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] } },
          totalExpenses: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } },
          totalRecords: { $sum: 1 },
        },
      },
      { $addFields: { netBalance: { $subtract: ["$totalIncome", "$totalExpenses"] } } },
      { $project: { _id: 0 } },
    ]);

    return sendSuccess(
      res,
      summary || { totalIncome: 0, totalExpenses: 0, netBalance: 0, totalRecords: 0 },
      "Summary fetched successfully."
    );
  } catch (err) {
    next(err);
  }
};

// GET /api/dashboard/recent
const getRecentActivity = async (req, res, next) => {
  try {
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));

    const records = await Record.find()
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .limit(limit);

    return sendSuccess(res, records, "Recent activity fetched successfully.");
  } catch (err) {
    next(err);
  }
};

// GET /api/dashboard/category-breakdown
const getCategoryBreakdown = async (req, res, next) => {
  try {
    const matchFilter = {
      isDeleted: false,
      ...buildDateFilter(req.query.startDate, req.query.endDate),
    };
    if (req.query.type) matchFilter.type = req.query.type;

    const breakdown = await Record.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: { category: "$category", type: "$type" },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          category: "$_id.category",
          type: "$_id.type",
          total: 1,
          count: 1,
        },
      },
      { $sort: { total: -1 } },
    ]);

    return sendSuccess(res, breakdown, "Category breakdown fetched successfully.");
  } catch (err) {
    next(err);
  }
};

// GET /api/dashboard/trends
const getTrends = async (req, res, next) => {
  try {
    const { period = "monthly", startDate, endDate } = req.query;
    const dateFilter = buildDateFilter(startDate, endDate);

    // Group by time period
    const dateGrouping =
      period === "weekly"
        ? { year: { $year: "$date" }, week: { $week: "$date" } }
        : period === "daily"
        ? { year: { $year: "$date" }, month: { $month: "$date" }, day: { $dayOfMonth: "$date" } }
        : { year: { $year: "$date" }, month: { $month: "$date" } };

    const trends = await Record.aggregate([
      { $match: { isDeleted: false, ...dateFilter } },
      {
        $group: {
          _id: { ...dateGrouping, type: "$type" },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          period: "$_id",
          type: "$_id.type",
          total: 1,
          count: 1,
        },
      },
      { $sort: { "period.year": 1, "period.month": 1, "period.week": 1, "period.day": 1 } },
    ]);

    return sendSuccess(res, trends, `${period} trends fetched successfully.`);
  } catch (err) {
    next(err);
  }
};

module.exports = { getSummary, getCategoryBreakdown, getTrends, getRecentActivity };