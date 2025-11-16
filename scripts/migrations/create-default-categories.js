#!/usr/bin/env node

/**
 * Migration script to create default "Uncategorized" categories for users
 * This script should be run after deploying the collection categories feature
 */

const { MongoClient } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGO_URI || process.env.DATABASE_URL;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI environment variable is required');
  process.exit(1);
}

async function createDefaultCategories() {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');
    
    const db = client.db();
    const usersCollection = db.collection('users');
    const categoriesCollection = db.collection('collectioncategories');
    
    // Find all users who have collections but no categories
    const usersWithCollections = await usersCollection.aggregate([
      {
        $lookup: {
          from: 'collections',
          localField: '_id',
          foreignField: 'owner',
          as: 'collections'
        }
      },
      {
        $match: {
          'collections.0': { $exists: true }, // Has at least one collection
          status: 'active'
        }
      },
      {
        $lookup: {
          from: 'collectioncategories',
          localField: '_id',
          foreignField: 'owner',
          as: 'categories'
        }
      },
      {
        $match: {
          'categories.0': { $exists: false } // Has no categories
        }
      }
    ]).toArray();
    
    console.log(`📊 Found ${usersWithCollections.length} users with collections but no categories`);
    
    if (usersWithCollections.length === 0) {
      console.log('✅ No users need default categories');
      return;
    }
    
    // Create default "Uncategorized" category for each user
    const categoriesToInsert = usersWithCollections.map(user => ({
      name: 'Uncategorized',
      description: 'Collections without a specific category',
      color: '#6b7280',
      icon: '📁',
      owner: user._id,
      tenantId: user.tenantId || 'default',
      collections: [],
      order: 0,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    }));
    
    if (categoriesToInsert.length > 0) {
      const result = await categoriesCollection.insertMany(categoriesToInsert);
      console.log(`✅ Created ${result.insertedCount} default "Uncategorized" categories`);
    }
    
    console.log('🎉 Migration completed successfully');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await client.close();
    console.log('✅ Disconnected from MongoDB');
  }
}

// Run the migration
createDefaultCategories()
  .then(() => {
    console.log('✅ Migration script completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Migration script failed:', error);
    process.exit(1);
  });
