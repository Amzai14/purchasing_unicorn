import mongoose from 'mongoose';

const shortLinkSchema = new mongoose.Schema({
  shortId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  originalUrl: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  clickCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index pour améliorer les performances
shortLinkSchema.index({ shortId: 1 });
shortLinkSchema.index({ createdAt: -1 });

const ShortLink = mongoose.models.ShortLink || mongoose.model('ShortLink', shortLinkSchema);

export { ShortLink };
export default ShortLink;









