import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import mongoose from 'mongoose';
import { dbConnect } from '../../app/lib/mongodb.js';
import Organization from '../../app/models/Organization.js';
import User from '../../app/models/User.js';
import Team from '../../app/models/Team.js';
import Collection from '../../app/models/Collection.js';
import Feed from '../../app/models/Feed.js';
import Notification from '../../app/models/Notification.js';
import Session from '../../app/models/Session.js';

/**
 * Migration script to add tenantId to all existing records
 * This script creates a default organization and assigns all existing data to it
 */

const DEFAULT_TENANT_ID = 'default';
const DEFAULT_ORG_NAME = 'Default Organization';

async function createDefaultOrganization() {
  try {
    console.log('Creating default organization...');
    
    // Check if default organization already exists
    let defaultOrg = await Organization.findOne({ tenantId: DEFAULT_TENANT_ID });
    
    if (!defaultOrg) {
      // Find the first user to be the owner
      const firstUser = await User.findOne().sort({ createdAt: 1 });
      
      if (!firstUser) {
        console.log('No users found, creating organization without owner...');
        // Create default organization without owner
        defaultOrg = new Organization({
          tenantId: DEFAULT_TENANT_ID,
          name: DEFAULT_ORG_NAME,
          subdomain: 'default',
          owner: null,
          admins: [],
          status: 'active',
          subscriptionPlan: 'free',
          subscriptionStatus: 'active'
        });
      } else {
        // Create default organization with first user as owner
        defaultOrg = new Organization({
          tenantId: DEFAULT_TENANT_ID,
          name: DEFAULT_ORG_NAME,
          subdomain: 'default',
          owner: firstUser._id,
          admins: [firstUser._id],
          status: 'active',
          subscriptionPlan: 'free',
          subscriptionStatus: 'active'
        });
      }

      await defaultOrg.save();
      console.log('✅ Default organization created:', defaultOrg.tenantId);
    } else {
      console.log('✅ Default organization already exists:', defaultOrg.tenantId);
    }

    return defaultOrg;
  } catch (error) {
    console.error('❌ Error creating default organization:', error);
    throw error;
  }
}

async function migrateUsers(defaultOrg) {
  try {
    console.log('Migrating users...');
    
    const usersWithoutTenant = await User.find({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    console.log(`Found ${usersWithoutTenant.length} users without tenantId`);

    for (const user of usersWithoutTenant) {
      await User.findByIdAndUpdate(user._id, {
        tenantId: DEFAULT_TENANT_ID,
        organizationRole: user._id.equals(defaultOrg.owner) ? 'owner' : 'member'
      });
    }

    console.log(`✅ Migrated ${usersWithoutTenant.length} users`);
  } catch (error) {
    console.error('❌ Error migrating users:', error);
    throw error;
  }
}

async function migrateTeams(defaultOrg) {
  try {
    console.log('Migrating teams...');
    
    const teamsWithoutTenant = await Team.find({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    console.log(`Found ${teamsWithoutTenant.length} teams without tenantId`);

    for (const team of teamsWithoutTenant) {
      await Team.findByIdAndUpdate(team._id, {
        tenantId: DEFAULT_TENANT_ID
      });
    }

    console.log(`✅ Migrated ${teamsWithoutTenant.length} teams`);
  } catch (error) {
    console.error('❌ Error migrating teams:', error);
    throw error;
  }
}

async function migrateCollections(defaultOrg) {
  try {
    console.log('Migrating collections...');
    
    const collectionsWithoutTenant = await Collection.find({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    console.log(`Found ${collectionsWithoutTenant.length} collections without tenantId`);

    for (const collection of collectionsWithoutTenant) {
      await Collection.findByIdAndUpdate(collection._id, {
        tenantId: DEFAULT_TENANT_ID
      });
    }

    console.log(`✅ Migrated ${collectionsWithoutTenant.length} collections`);
  } catch (error) {
    console.error('❌ Error migrating collections:', error);
    throw error;
  }
}

async function migrateFeeds(defaultOrg) {
  try {
    console.log('Migrating feeds...');
    
    const feedsWithoutTenant = await Feed.find({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    console.log(`Found ${feedsWithoutTenant.length} feeds without tenantId`);

    for (const feed of feedsWithoutTenant) {
      await Feed.findByIdAndUpdate(feed._id, {
        tenantId: DEFAULT_TENANT_ID
      });
    }

    console.log(`✅ Migrated ${feedsWithoutTenant.length} feeds`);
  } catch (error) {
    console.error('❌ Error migrating feeds:', error);
    throw error;
  }
}

async function migrateNotifications(defaultOrg) {
  try {
    console.log('Migrating notifications...');
    
    const notificationsWithoutTenant = await Notification.find({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    console.log(`Found ${notificationsWithoutTenant.length} notifications without tenantId`);

    for (const notification of notificationsWithoutTenant) {
      await Notification.findByIdAndUpdate(notification._id, {
        tenantId: DEFAULT_TENANT_ID
      });
    }

    console.log(`✅ Migrated ${notificationsWithoutTenant.length} notifications`);
  } catch (error) {
    console.error('❌ Error migrating notifications:', error);
    throw error;
  }
}

async function migrateSessions(defaultOrg) {
  try {
    console.log('Migrating sessions...');
    
    const sessionsWithoutTenant = await Session.find({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    console.log(`Found ${sessionsWithoutTenant.length} sessions without tenantId`);

    for (const session of sessionsWithoutTenant) {
      await Session.findByIdAndUpdate(session._id, {
        tenantId: DEFAULT_TENANT_ID
      });
    }

    console.log(`✅ Migrated ${sessionsWithoutTenant.length} sessions`);
  } catch (error) {
    console.error('❌ Error migrating sessions:', error);
    throw error;
  }
}

async function validateMigration() {
  try {
    console.log('Validating migration...');
    
    // Check that all records have tenantId
    const usersWithoutTenant = await User.countDocuments({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    const teamsWithoutTenant = await Team.countDocuments({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    const collectionsWithoutTenant = await Collection.countDocuments({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    const feedsWithoutTenant = await Feed.countDocuments({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    const notificationsWithoutTenant = await Notification.countDocuments({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    const sessionsWithoutTenant = await Session.countDocuments({ 
      $or: [
        { tenantId: { $exists: false } },
        { tenantId: null },
        { tenantId: '' }
      ]
    });

    const totalWithoutTenant = usersWithoutTenant + teamsWithoutTenant + collectionsWithoutTenant + 
                              feedsWithoutTenant + notificationsWithoutTenant + sessionsWithoutTenant;

    if (totalWithoutTenant === 0) {
      console.log('✅ Migration validation successful - all records have tenantId');
    } else {
      console.log('❌ Migration validation failed:');
      console.log(`  - Users without tenantId: ${usersWithoutTenant}`);
      console.log(`  - Teams without tenantId: ${teamsWithoutTenant}`);
      console.log(`  - Collections without tenantId: ${collectionsWithoutTenant}`);
      console.log(`  - Feeds without tenantId: ${feedsWithoutTenant}`);
      console.log(`  - Notifications without tenantId: ${notificationsWithoutTenant}`);
      console.log(`  - Sessions without tenantId: ${sessionsWithoutTenant}`);
    }

    return totalWithoutTenant === 0;
  } catch (error) {
    console.error('❌ Error validating migration:', error);
    throw error;
  }
}

async function main() {
  try {
    console.log('🚀 Starting tenant migration...');
    
    // Connect to database
    await dbConnect();
    console.log('✅ Connected to database');

    // Create default organization
    const defaultOrg = await createDefaultOrganization();

    // Migrate all data
    await migrateUsers(defaultOrg);
    await migrateTeams(defaultOrg);
    await migrateCollections(defaultOrg);
    await migrateFeeds(defaultOrg);
    await migrateNotifications(defaultOrg);
    await migrateSessions(defaultOrg);

    // Validate migration
    const isValid = await validateMigration();

    if (isValid) {
      console.log('🎉 Migration completed successfully!');
      console.log(`Default organization: ${defaultOrg.name} (${defaultOrg.tenantId})`);
    } else {
      console.log('❌ Migration completed with errors. Please review the validation results.');
      process.exit(1);
    }

  } catch (error) {
    console.error('💥 Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('✅ Disconnected from database');
  }
}

// Run migration if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { main as migrateTenantIds };
