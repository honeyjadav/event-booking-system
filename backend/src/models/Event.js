const mongoose = require("mongoose");

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

const eventSchema = new mongoose.Schema(
  {
    // Stored trimmed and UPPERCASE, so "rock-01" and "ROCK-01" are the same code
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES },
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: "seatsAvailable must be a whole number" },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true, // adds `id`
      versionKey: false, // drops __v
      transform: (doc, ret) => {
        delete ret._id;
        return ret;
      },
    },
  }
);

// Searches and the upcoming list filter by date and category
eventSchema.index({ date: 1 });
eventSchema.index({ category: 1 });

const Event = mongoose.model("Event", eventSchema);
Event.CATEGORIES = CATEGORIES;

module.exports = Event;