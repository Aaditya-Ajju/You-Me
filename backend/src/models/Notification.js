import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['follow', 'room_invite', 'room_join', 'message', 'mention'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    metadata: {
      roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
      messageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
