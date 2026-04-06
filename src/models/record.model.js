const mongoose = require("mongoose");

const RECORD_TYPES = ["income", "expense"];

const CATEGORIES = [
  "salary", "freelance", "investment", "rent", "utilities",
  "food", "transport", "healthcare", "entertainment", "education", "other",
];

const recordSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than 0"],
    },
    type: {
      type: String,
      enum: { values: RECORD_TYPES, message: "Type must be income or expense" },
      required: [true, "Type is required"],
    },
    category: {
      type: String,
      enum: { values: CATEGORIES, message: `Category must be one of: ${CATEGORIES.join(", ")}` },
      required: [true, "Category is required"],
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        delete ret.isDeleted;
        delete ret.deletedAt;
        return ret;
      },
    },
  }
);

// Automatically exclude soft-deleted records from all queries
recordSchema.pre(/^find/, function () {
  if (!this.getOptions().includeDeleted) {
    this.where({ isDeleted: false });
  }
});

// Indexes for faster queries
recordSchema.index({ date: -1 });
recordSchema.index({ type: 1, category: 1 });
recordSchema.index({ createdBy: 1 });

const Record = mongoose.model("Record", recordSchema);
module.exports = { Record, RECORD_TYPES, CATEGORIES };