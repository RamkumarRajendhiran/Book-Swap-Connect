const mongoose = require('mongoose');

const SWAP_STATUSES = ['pending', 'accepted', 'declined', 'completed', 'cancelled'];

const swapSchema = new mongoose.Schema(
  {
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
      index: true
    },
    message: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Swap message cannot exceed 300 characters']
    },
    status: {
      type: String,
      enum: SWAP_STATUSES,
      default: 'pending',
      index: true
    },
    ownerLocation: {
      type: String,
      default: '',
      trim: true,
      maxlength: [150, 'Location cannot exceed 150 characters']
    },
    requesterLocation: {
      type: String,
      default: '',
      trim: true,
      maxlength: [150, 'Location cannot exceed 150 characters']
    },
    acceptedAt: {
      type: Date,
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        ret.id = ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

swapSchema.index({ requester: 1, createdAt: -1 });
swapSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('Swap', swapSchema);
module.exports.SWAP_STATUSES = SWAP_STATUSES;
