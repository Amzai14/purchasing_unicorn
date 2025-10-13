import mongoose from 'mongoose';

const FamilleAchatSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  isPermanent: {
    type: Boolean,
    default: false,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
  },
}, {
  timestamps: true,
});

export default mongoose.models.FamilleAchat || mongoose.model('FamilleAchat', FamilleAchatSchema);
