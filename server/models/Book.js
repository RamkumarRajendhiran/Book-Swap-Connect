const mongoose = require('mongoose');

const VALID_GENRES = [
  'fiction',
  'non-fiction',
  'scifi',
  'technology',
  'history',
  'mystery',
  'fantasy',
  'classic',
  'other'
];

const VALID_CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

const bookSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters']
    },
    author: {
      type: String,
      default: 'Unknown Author',
      trim: true,
      maxlength: [120, 'Author cannot exceed 120 characters']
    },
    genre: {
      type: String,
      enum: {
        values: VALID_GENRES,
        message: 'Invalid book genre'
      },
      lowercase: true,
      trim: true,
      default: 'fiction'
    },
    condition: {
      type: String,
      enum: {
        values: VALID_CONDITIONS,
        message: 'Invalid book condition'
      },
      default: 'Good'
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [600, 'Description cannot exceed 600 characters']
    },
    coverUrl: {
      type: String,
      default: '',
      maxlength: [2500000, 'Cover image is too large']
    },
    available: {
      type: Boolean,
      default: true,
      index: true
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

bookSchema.index({ owner: 1, createdAt: -1 });
bookSchema.index({ title: 'text', author: 'text', genre: 'text' });

module.exports = mongoose.model('Book', bookSchema);
module.exports.VALID_GENRES = VALID_GENRES;
module.exports.VALID_CONDITIONS = VALID_CONDITIONS;
