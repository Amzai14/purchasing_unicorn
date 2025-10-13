import mongoose from 'mongoose';
import { dbConnect } from '../app/lib/mongodb.js';
import Organization from '../app/models/Organization.js';
import User from '../app/models/User.js';
import Team from '../app/models/Team.js';
import Collection from '../app/models/Collection.js';
import Feed from '../app/models/Feed.js';

/**
 * Seed script to create test data for multi-tenant architecture
 * Creates 2-3 test organizations with users, teams, collections, and feeds
 */

const TEST_ORGANIZATIONS = [
  {
    tenantId: 'acme-corp',
    name: 'Acme Corporation',
    subdomain: 'acme',
    description: 'Leading technology company'
  },
  {
    tenantId: 'tech-startup',
    name: 'Tech Startup Inc',
    subdomain: 'startup',
    description: 'Innovative startup company'
  },
  {
    tenantId: 'consulting-firm',
    name: 'Consulting Firm LLC',
    subdomain: 'consulting',
    description: 'Business consulting services'
  }
];

const TEST_USERS = [
  // Acme Corp users
  {
    email: 'john.doe@acme.com',
    firstName: 'John',
    lastName: 'Doe',
    tenantId: 'acme-corp',
    organizationRole: 'owner'
  },
  {
    email: 'jane.smith@acme.com',
    firstName: 'Jane',
    lastName: 'Smith',
    tenantId: 'acme-corp',
    organizationRole: 'admin'
  },
  {
    email: 'bob.wilson@acme.com',
    firstName: 'Bob',
    lastName: 'Wilson',
    tenantId: 'acme-corp',
    organizationRole: 'member'
  },
  // Tech Startup users
  {
    email: 'alice.johnson@startup.com',
    firstName: 'Alice',
    lastName: 'Johnson',
    tenantId: 'tech-startup',
    organizationRole: 'owner'
  },
  {
    email: 'charlie.brown@startup.com',
    firstName: 'Charlie',
    lastName: 'Brown',
    tenantId: 'tech-startup',
    organizationRole: 'member'
  },
  // Consulting Firm users
  {
    email: 'david.lee@consulting.com',
    firstName: 'David',
    lastName: 'Lee',
    tenantId: 'consulting-firm',
    organizationRole: 'owner'
  }
];

async function createTestOrganizations() {
  console.log('Creating test organizations...');
  
  const organizations = [];
  
  for (const orgData of TEST_ORGANIZATIONS) {
    // Find the owner user for this organization
    const ownerUser = TEST_USERS.find(user => 
      user.tenantId === orgData.tenantId && user.organizationRole === 'owner'
    );
    
    if (!ownerUser) {
      console.log(`⚠️  No owner found for ${orgData.tenantId}, skipping...`);
      continue;
    }
    
    // Check if organization already exists
    let organization = await Organization.findByTenantId(orgData.tenantId);
    
    if (!organization) {
      organization = new Organization({
        ...orgData,
        owner: new mongoose.Types.ObjectId(), // Will be updated after user creation
        admins: [],
        status: 'active',
        subscriptionPlan: 'pro',
        subscriptionStatus: 'active'
      });
      
      await organization.save();
      console.log(`✅ Created organization: ${organization.name} (${organization.tenantId})`);
    } else {
      console.log(`✅ Organization already exists: ${organization.name} (${organization.tenantId})`);
    }
    
    organizations.push(organization);
  }
  
  return organizations;
}

async function createTestUsers(organizations) {
  console.log('Creating test users...');
  
  const users = [];
  
  for (const userData of TEST_USERS) {
    // Check if user already exists
    let user = await User.findOne({ email: userData.email });
    
    if (!user) {
      user = new User({
        ...userData,
        password: 'password123', // Will be hashed by middleware
        role: 'user',
        status: 'active'
      });
      
      await user.save();
      console.log(`✅ Created user: ${user.firstName} ${user.lastName} (${user.email})`);
    } else {
      console.log(`✅ User already exists: ${user.firstName} ${user.lastName} (${user.email})`);
    }
    
    users.push(user);
    
    // Update organization owner if this is the owner user
    const organization = organizations.find(org => org.tenantId === userData.tenantId);
    if (organization && userData.organizationRole === 'owner') {
      organization.owner = user._id;
      organization.admins = [user._id];
      await organization.save();
    }
  }
  
  return users;
}

async function createTestTeams(organizations, users) {
  console.log('Creating test teams...');
  
  const teams = [];
  
  for (const organization of organizations) {
    const orgUsers = users.filter(user => user.tenantId === organization.tenantId);
    const owner = orgUsers.find(user => user.organizationRole === 'owner');
    
    if (!owner) continue;
    
    // Create main team
    let team = await Team.findOne({ 
      name: `${organization.name} Main Team`,
      tenantId: organization.tenantId 
    });
    
    if (!team) {
      team = new Team({
        name: `${organization.name} Main Team`,
        tenantId: organization.tenantId,
        owner: owner._id,
        description: `Main team for ${organization.name}`,
        members: orgUsers.map(user => ({
          user: user._id,
          role: user.organizationRole === 'owner' ? 'owner' : 'member',
          status: 'active'
        }))
      });
      
      await team.save();
      console.log(`✅ Created team: ${team.name}`);
    } else {
      console.log(`✅ Team already exists: ${team.name}`);
    }
    
    teams.push(team);
  }
  
  return teams;
}

async function createTestCollections(organizations, users) {
  console.log('Creating test collections...');
  
  const collections = [];
  
  for (const organization of organizations) {
    const orgUsers = users.filter(user => user.tenantId === organization.tenantId);
    const owner = orgUsers.find(user => user.organizationRole === 'owner');
    
    if (!owner) continue;
    
    // Create sample collections
    const collectionData = [
      {
        name: `${organization.name} - News`,
        description: 'Latest news and updates',
        color: '#3B82F6',
        icon: '📰'
      },
      {
        name: `${organization.name} - Research`,
        description: 'Research and analysis',
        color: '#10B981',
        icon: '🔬'
      },
      {
        name: `${organization.name} - Projects`,
        description: 'Active projects and initiatives',
        color: '#F59E0B',
        icon: '🚀'
      }
    ];
    
    for (const data of collectionData) {
      let collection = await Collection.findOne({ 
        name: data.name,
        tenantId: organization.tenantId 
      });
      
      if (!collection) {
        collection = new Collection({
          ...data,
          tenantId: organization.tenantId,
          owner: owner._id,
          status: 'active',
          settings: {
            allowComments: true,
            allowAnnotations: true
          }
        });
        
        await collection.save();
        console.log(`✅ Created collection: ${collection.name}`);
      } else {
        console.log(`✅ Collection already exists: ${collection.name}`);
      }
      
      collections.push(collection);
    }
  }
  
  return collections;
}

async function createTestFeeds(organizations) {
  console.log('Creating test feeds...');
  
  const feeds = [];
  
  for (const organization of organizations) {
    const feedData = [
      {
        id: `${organization.tenantId}-tech-news`,
        title: `${organization.name} - Tech News`,
        slug: `${organization.tenantId}-tech-news`,
        description: 'Technology news and updates',
        sourceMode: 'google_news',
        includeKeywords: 'technology innovation',
        tenantId: organization.tenantId
      },
      {
        id: `${organization.tenantId}-industry-news`,
        title: `${organization.name} - Industry News`,
        slug: `${organization.tenantId}-industry-news`,
        description: 'Industry-specific news',
        sourceMode: 'rss',
        urls: ['https://example.com/rss'],
        tenantId: organization.tenantId
      }
    ];
    
    for (const data of feedData) {
      let feed = await Feed.findOne({ 
        id: data.id,
        tenantId: organization.tenantId 
      });
      
      if (!feed) {
        feed = new Feed(data);
        await feed.save();
        console.log(`✅ Created feed: ${feed.title}`);
      } else {
        console.log(`✅ Feed already exists: ${feed.title}`);
      }
      
      feeds.push(feed);
    }
  }
  
  return feeds;
}

async function validateSeedData() {
  console.log('Validating seed data...');
  
  const orgCount = await Organization.countDocuments({ 
    tenantId: { $in: TEST_ORGANIZATIONS.map(org => org.tenantId) } 
  });
  
  const userCount = await User.countDocuments({ 
    email: { $in: TEST_USERS.map(user => user.email) } 
  });
  
  const teamCount = await Team.countDocuments({ 
    tenantId: { $in: TEST_ORGANIZATIONS.map(org => org.tenantId) } 
  });
  
  const collectionCount = await Collection.countDocuments({ 
    tenantId: { $in: TEST_ORGANIZATIONS.map(org => org.tenantId) } 
  });
  
  const feedCount = await Feed.countDocuments({ 
    tenantId: { $in: TEST_ORGANIZATIONS.map(org => org.tenantId) } 
  });
  
  console.log('📊 Seed data summary:');
  console.log(`  - Organizations: ${orgCount}`);
  console.log(`  - Users: ${userCount}`);
  console.log(`  - Teams: ${teamCount}`);
  console.log(`  - Collections: ${collectionCount}`);
  console.log(`  - Feeds: ${feedCount}`);
  
  return {
    organizations: orgCount,
    users: userCount,
    teams: teamCount,
    collections: collectionCount,
    feeds: feedCount
  };
}

async function main() {
  try {
    console.log('🌱 Starting multi-tenant seed...');
    
    // Connect to database
    await dbConnect();
    console.log('✅ Connected to database');
    
    // Create test data
    const organizations = await createTestOrganizations();
    const users = await createTestUsers(organizations);
    const teams = await createTestTeams(organizations, users);
    const collections = await createTestCollections(organizations, users);
    const feeds = await createTestFeeds(organizations);
    
    // Validate seed data
    await validateSeedData();
    
    console.log('🎉 Multi-tenant seed completed successfully!');
    console.log('\n📋 Test organizations created:');
    organizations.forEach(org => {
      console.log(`  - ${org.name} (${org.tenantId}) - https://${org.subdomain}.localhost:3000`);
    });
    
    console.log('\n👥 Test users created:');
    users.forEach(user => {
      console.log(`  - ${user.firstName} ${user.lastName} (${user.email}) - ${user.organizationRole}`);
    });
    
  } catch (error) {
    console.error('💥 Seed failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('✅ Disconnected from database');
  }
}

// Run seed if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { main as seedMultiTenant };
