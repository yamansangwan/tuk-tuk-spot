const mongoose = require("mongoose");

const spotSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 240,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    category: {
      type: String,
      enum: ["auto-rickshaw"],
      default: "auto-rickshaw",
      required: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    geo: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
        required: true,
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (coordinates) =>
            coordinates.length === 2 &&
            coordinates.every(Number.isFinite) &&
            coordinates[0] >= 68 &&
            coordinates[0] <= 97.5 &&
            coordinates[1] >= 6.5 &&
            coordinates[1] <= 37.5,
          message: "Spot coordinates must be a valid point in India.",
        },
      },
    },
    status: {
      type: String,
      enum: ["pending", "active", "rejected"],
      default: "pending",
      required: true,
      index: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    moderatedAt: { type: Date, default: null },
    seedKey: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      select: false,
    },
  },
  { timestamps: true }
);

spotSchema.index({ geo: "2dsphere" });
spotSchema.index({ city: 1, status: 1 });
spotSchema.index({ createdBy: 1, createdAt: -1 });
spotSchema.index({ status: 1, createdAt: -1 });

module.exports =
  mongoose.models.Spot || mongoose.model("Spot", spotSchema);
