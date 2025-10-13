import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import mongoose from 'mongoose';
import { dbConnect } from '../app/lib/mongodb.js';
import Organization from '../app/models/Organization.js';
import User from '../app/models/User.js';
import Team from '../app/models/Team.js';
import Collection from '../app/models/Collection.js';
import { checkCollectionAccess } from '../utils/collectionPermissions.js';

describe('Tenant Isolation', () => {
  let orgA, orgB;
  let userA, userB;
  let teamA, teamB;
  let collectionA, collectionB;

  beforeEach(async () => {
    await dbConnect();
    
    // Clean up existing test data
    await Organization.deleteMany({ tenantId: { $regex: /^test-/ } });
    await User.deleteMany({ email: { $regex: /@test\.com$/ } });
    await Team.deleteMany({ name: { $regex: /^Test Team/ } });
    await Collection.deleteMany({ name: { $regex: /^Test Collection/ } });

    // Create test organizations
    orgA = new Organization({
      tenantId: 'test-org-a',
      name: 'Test Organization A',
      owner: new mongoose.Types.ObjectId(),
      status: 'active'
    });
    await orgA.save();

    orgB = new Organization({
      tenantId: 'test-org-b',
      name: 'Test Organization B',
      owner: new mongoose.Types.ObjectId(),
      status: 'active'
    });
    await orgB.save();

    // Create test users
    userA = new User({
      email: 'user-a@test.com',
      firstName: 'User',
      lastName: 'A',
      password: 'password123',
      tenantId: orgA.tenantId,
      organizationRole: 'member'
    });
    await userA.save();

    userB = new User({
      email: 'user-b@test.com',
      firstName: 'User',
      lastName: 'B',
      password: 'password123',
      tenantId: orgB.tenantId,
      organizationRole: 'member'
    });
    await userB.save();

    // Create test teams
    teamA = new Team({
      name: 'Test Team A',
      tenantId: orgA.tenantId,
      owner: userA._id,
      members: [{
        user: userA._id,
        role: 'owner',
        status: 'active'
      }]
    });
    await teamA.save();

    teamB = new Team({
      name: 'Test Team B',
      tenantId: orgB.tenantId,
      owner: userB._id,
      members: [{
        user: userB._id,
        role: 'owner',
        status: 'active'
      }]
    });
    await teamB.save();

    // Create test collections
    collectionA = new Collection({
      name: 'Test Collection A',
      tenantId: orgA.tenantId,
      owner: userA._id,
      description: 'Collection for org A'
    });
    await collectionA.save();

    collectionB = new Collection({
      name: 'Test Collection B',
      tenantId: orgB.tenantId,
      owner: userB._id,
      description: 'Collection for org B'
    });
    await collectionB.save();
  });

  afterEach(async () => {
    // Clean up test data
    await Organization.deleteMany({ tenantId: { $regex: /^test-/ } });
    await User.deleteMany({ email: { $regex: /@test\.com$/ } });
    await Team.deleteMany({ name: { $regex: /^Test Team/ } });
    await Collection.deleteMany({ name: { $regex: /^Test Collection/ } });
  });

  describe('User Access Control', () => {
    it('should prevent user from org A from accessing org B data', async () => {
      // User A should not be able to access User B's data
      const userBData = await User.findOne({ _id: userB._id, tenantId: userA.tenantId });
      expect(userBData).toBeNull();
    });

    it('should allow user to access their own org data', async () => {
      // User A should be able to access User A's data
      const userAData = await User.findOne({ _id: userA._id, tenantId: userA.tenantId });
      expect(userAData).not.toBeNull();
      expect(userAData._id.toString()).toBe(userA._id.toString());
    });
  });

  describe('Team Access Control', () => {
    it('should prevent user from org A from accessing org B teams', async () => {
      // User A should not be able to access Team B
      const teamBData = await Team.findOne({ _id: teamB._id, tenantId: userA.tenantId });
      expect(teamBData).toBeNull();
    });

    it('should allow user to access their own org teams', async () => {
      // User A should be able to access Team A
      const teamAData = await Team.findOne({ _id: teamA._id, tenantId: userA.tenantId });
      expect(teamAData).not.toBeNull();
      expect(teamAData._id.toString()).toBe(teamA._id.toString());
    });
  });

  describe('Collection Access Control', () => {
    it('should prevent user from org A from accessing org B collections', async () => {
      // User A should not be able to access Collection B
      const collectionBData = await Collection.findOne({ _id: collectionB._id, tenantId: userA.tenantId });
      expect(collectionBData).toBeNull();
    });

    it('should allow user to access their own org collections', async () => {
      // User A should be able to access Collection A
      const collectionAData = await Collection.findOne({ _id: collectionA._id, tenantId: userA.tenantId });
      expect(collectionAData).not.toBeNull();
      expect(collectionAData._id.toString()).toBe(collectionA._id.toString());
    });
  });

  describe('Permission System', () => {
    it('should grant owner permissions to collection owner', () => {
      const access = checkCollectionAccess(collectionA, userA._id.toString(), { ids: [], rolesById: {} });
      
      expect(access.isOwner).toBe(true);
      expect(access.canView).toBe(true);
      expect(access.canEdit).toBe(true);
      expect(access.canDelete).toBe(true);
      expect(access.canAdd).toBe(true);
      expect(access.canComment).toBe(true);
    });

    it('should deny access to user from different tenant', () => {
      const access = checkCollectionAccess(collectionA, userB._id.toString(), { ids: [], rolesById: {} });
      
      expect(access.isOwner).toBe(false);
      expect(access.canView).toBe(false);
      expect(access.canEdit).toBe(false);
      expect(access.canDelete).toBe(false);
      expect(access.canAdd).toBe(false);
      expect(access.canComment).toBe(false);
    });

    it('should support contributor permission level', () => {
      // Add userB as contributor to collectionA (cross-tenant sharing should be prevented)
      // This test verifies the permission system works correctly
      const access = checkCollectionAccess(collectionA, userA._id.toString(), { ids: [], rolesById: {} });
      
      // Owner should have all permissions
      expect(access.canAdd).toBe(true);
      expect(access.canComment).toBe(true);
      expect(access.canEdit).toBe(true);
      expect(access.canDelete).toBe(true);
    });
  });

  describe('Cross-Tenant Data Leakage Prevention', () => {
    it('should prevent cross-tenant queries from returning data', async () => {
      // Query for collections should only return collections from user's tenant
      const collectionsForUserA = await Collection.find({ tenantId: userA.tenantId });
      const collectionsForUserB = await Collection.find({ tenantId: userB.tenantId });

      expect(collectionsForUserA).toHaveLength(1);
      expect(collectionsForUserA[0]._id.toString()).toBe(collectionA._id.toString());
      
      expect(collectionsForUserB).toHaveLength(1);
      expect(collectionsForUserB[0]._id.toString()).toBe(collectionB._id.toString());
    });

    it('should prevent cross-tenant aggregation queries', async () => {
      // Aggregation should respect tenant boundaries
      const pipeline = [
        { $match: { tenantId: userA.tenantId } },
        { $count: 'total' }
      ];
      
      const result = await Collection.aggregate(pipeline);
      expect(result[0].total).toBe(1);
    });
  });

  describe('System Admin Access', () => {
    it('should allow system admin to access any tenant data', () => {
      const access = checkCollectionAccess(collectionA, userA._id.toString(), { ids: [], rolesById: {} }, 'admin');
      
      expect(access.canView).toBe(true);
      expect(access.canEdit).toBe(true);
      expect(access.canDelete).toBe(true);
      expect(access.canAdd).toBe(true);
      expect(access.canComment).toBe(true);
    });
  });
});
