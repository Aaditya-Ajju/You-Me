import mongoose from 'mongoose';

const MAX_SEATS = 5;

const seatSchema = new mongoose.Schema(
  {
    position: { type: Number, required: true, min: 0, max: MAX_SEATS - 1 },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isMuted: { type: Boolean, default: true },
    isLocked: { type: Boolean, default: false },
  },
  { _id: false }
);

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Room name is required'],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      maxlength: 300,
      default: '',
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
    },
    category: {
      type: String,
      enum: ['general', 'music', 'gaming', 'education', 'sports', 'entertainment', 'technology', 'other'],
      default: 'general',
    },
    seats: [seatSchema],
    audience: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isActive: {
      type: Boolean,
      default: true,
    },
    tags: [{ type: String, trim: true }],
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.totalUsers = (ret.seats?.filter((s) => s.user)?.length || 0) + (ret.audience?.length || 0);
        delete ret.__v;
        return ret;
      },
    },
  }
);

roomSchema.index({ isActive: 1, type: 1, createdAt: -1 });
roomSchema.index({ host: 1 });

export { MAX_SEATS };
const Room = mongoose.model('Room', roomSchema);
export default Room;
