#!/usr/bin/env node

/**
 * Debug script to check collection access permissions
 * Usage: node debug-collection-access.js <collectionId> [userId]
 */

import mongoose from 'mongoose';
import { Collection } from './app/models/Collection.js';
import { User } from './app/models/User.js';
import { getUserTeamContext, checkCollectionAccess } from './utils/collectionPermissions.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/achatnews';

async function debugCollectionAccess(collectionId, userId = null) {
  try {
    console.log('🔍 Debugging collection access...');
    console.log(`Collection ID: ${collectionId}`);
    
    // Connect to database
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find the collection
    const collection = await Collection.findById(collectionId)
      .populate([
        { path: 'owner', select: 'firstName lastName email' },
        { path: 'sharing.sharedWith.user', select: 'firstName lastName email' },
        { path: 'sharing.sharedWith.team', select: 'name slug' },
      ]);

    if (!collection) {
      console.log('❌ Collection not found');
      return;
    }

    console.log('\n📁 Collection Details:');
    console.log(`- Name: ${collection.name}`);
    console.log(`- Owner: ${collection.owner?.email} (${collection.owner?._id})`);
    console.log(`- Team: ${collection.team || 'None'}`);
    console.log(`- Status: ${collection.status}`);
    console.log(`- Visibility: ${collection.visibility}`);
    console.log(`- Is Public: ${collection.sharing?.isPublic || false}`);
    console.log(`- Public Access: ${collection.sharing?.publicAccess || 'N/A'}`);
    console.log(`- Shared With: ${collection.sharing?.sharedWith?.length || 0} users/teams`);

    if (collection.sharing?.sharedWith?.length > 0) {
      console.log('\n👥 Shared With:');
      collection.sharing.sharedWith.forEach((share, index) => {
        console.log(`  ${index + 1}. ${share.user?.email || share.team?.name} (${share.permission})`);
      });
    }

    // If userId provided, check access for that user
    if (userId) {
      console.log(`\n🔐 Checking access for user: ${userId}`);
      
      const user = await User.findById(userId);
      if (!user) {
        console.log('❌ User not found');
        return;
      }

      console.log(`- User: ${user.email} (${user._id})`);
      
      const teamContext = await getUserTeamContext(userId);
      console.log(`- Team Context:`, teamContext);
      
      const access = checkCollectionAccess(collection, userId, teamContext, user.role);
      console.log(`- Access Result:`, access);
      
      if (access.canView) {
        console.log('✅ User has access to this collection');
      } else {
        console.log('❌ User does NOT have access to this collection');
        console.log('   Reasons:');
        console.log(`   - Is Owner: ${collection.owner?.toString() === userId}`);
        console.log(`   - Has Team Access: ${teamContext.ids.includes(collection.team?.toString())}`);
        console.log(`   - Is Public: ${collection.sharing?.isPublic}`);
        console.log(`   - Is Shared With User: ${collection.sharing?.sharedWith?.some(s => s.user?.toString() === userId)}`);
        console.log(`   - Is Shared With Team: ${collection.sharing?.sharedWith?.some(s => teamContext.ids.includes(s.team?.toString()))}`);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Get command line arguments
const collectionId = process.argv[2];
const userId = process.argv[3];

if (!collectionId) {
  console.log('Usage: node debug-collection-access.js <collectionId> [userId]');
  console.log('Example: node debug-collection-access.js 68e1d46142150d671b6afe7a');
  process.exit(1);
}

debugCollectionAccess(collectionId, userId);
