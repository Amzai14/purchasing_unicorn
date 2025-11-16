import mongoose from 'mongoose';

const CollectionCategorySchema = new mongoose.Schema({
  // Multi-tenant support
  tenantId: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },

  // Basic information
  name: {
    type: String,
    required: [true, 'Category name is required'],
    trim: true,
    maxlength: [50, 'Category name cannot exceed 50 characters'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [200, 'Description cannot exceed 200 characters'],
  },
  color: {
    type: String,
    default: '#3b82f6',
    validate: {
      validator: function(v) {
        return /^#[0-9A-F]{6}$/i.test(v);
      },
      message: 'Color must be a valid hex color'
    }
  },
  icon: {
    type: String,
    default: '📁',
    trim: true
  },

  // Owner and permissions
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  // Collections in this category
  collections: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collection',
  }],

  // Ordering
  order: {
    type: Number,
    default: 0,
  },

  // Status
  status: {
    type: String,
    enum: ['active', 'archived'],
    default: 'active',
  },

  // Metadata
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for collections count
CollectionCategorySchema.virtual('collectionsCount').get(function() {
  return this.collections ? this.collections.length : 0;
});

// Indexes
CollectionCategorySchema.index({ tenantId: 1, owner: 1 });
CollectionCategorySchema.index({ tenantId: 1, status: 1 });

const CollectionCategory = mongoose.models.CollectionCategory || mongoose.model('CollectionCategory', CollectionCategorySchema);
export default CollectionCategory;
