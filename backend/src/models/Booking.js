const mongoose = require("mongoose");
const jsonOptions = require("./jsonOptions");

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    tickets: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: "tickets must be a whole number" },
    },
    // event.price x tickets, frozen at booking time
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
    cancelledAt: { type: Date },
  },
  { timestamps: true, toJSON: jsonOptions }
);

// "My bookings" looks up by user, newest first
bookingSchema.index({ user: 1, bookedAt: -1 });

module.exports = mongoose.model("Booking", bookingSchema);