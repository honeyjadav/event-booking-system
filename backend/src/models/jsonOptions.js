/** Shared toJSON settings: expose `id`, hide `_id` and `__v`. */
module.exports = {
  virtuals: true,
  versionKey: false,
  transform: (doc, ret) => {
    delete ret._id;
    return ret;
  },
};