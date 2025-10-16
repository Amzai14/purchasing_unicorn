import mongoose from 'mongoose';

const FeedSchema = new mongoose.Schema({
  // Multi-tenant support
  tenantId: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: String,
  familleAchat: String,
  language: String,
  country: String,
  sourceMode: { type: String, required: true },
  includeKeywords: String,
  exactPhrase: String,
  excludeWords: String,
  website: String,
  intitle: String,
  dateFilter: String,
  urls: [String],
  isActive: { type: Boolean, default: true },
}, { 
  timestamps: true 
});

export default mongoose.models.Feed || mongoose.model('Feed', FeedSchema);