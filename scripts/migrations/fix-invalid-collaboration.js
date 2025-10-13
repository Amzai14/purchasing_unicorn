/*
  Migration: Scan collections for invalid collaboration subdocuments and repair/remove them.
  - Remove comments missing author or message
  - Remove activity entries missing type or user (when type requires a user)
  - Normalize dates and ensure arrays exist
  Usage:
    MONGODB_URI="mongodb://localhost:27017/yourdb" node scripts/migrations/fix-invalid-collaboration.js
*/

import mongoose from 'mongoose';
import { dbConnect } from '../../app/lib/mongodb.js';
import { Collection } from '../../app/models/Collection.js';

function isValidComment(comment) {
  if (!comment) return false;
  const hasAuthor = Boolean(comment.author);
  const hasMessage = typeof comment.message === 'string' && comment.message.trim().length > 0;
  return hasAuthor && hasMessage;
}

function isValidActivity(activity) {
  if (!activity) return false;
  const hasType = typeof activity.type === 'string' && activity.type.length > 0;
  // Many activity entries are tied to a user context; keep only if user exists
  const hasUser = Boolean(activity.user);
  return hasType && hasUser;
}

async function run() {
  await dbConnect();

  const cursor = Collection.find({}).cursor();
  let scanned = 0;
  let updated = 0;

  for await (const col of cursor) {
    scanned += 1;

    let changed = false;
    if (!col.collaboration || typeof col.collaboration !== 'object') {
      col.collaboration = { comments: [], activity: [] };
      changed = true;
    }

    if (!Array.isArray(col.collaboration.comments)) {
      col.collaboration.comments = [];
      changed = true;
    }

    if (!Array.isArray(col.collaboration.activity)) {
      col.collaboration.activity = [];
      changed = true;
    }

    const beforeComments = col.collaboration.comments.length;
    col.collaboration.comments = col.collaboration.comments.filter(isValidComment).map(c => {
      if (!c.createdAt) c.createdAt = new Date();
      if (!c.updatedAt) c.updatedAt = c.createdAt;
      return c;
    });
    const afterComments = col.collaboration.comments.length;
    if (afterComments !== beforeComments) changed = true;

    const beforeActivity = col.collaboration.activity.length;
    col.collaboration.activity = col.collaboration.activity.filter(isValidActivity).map(a => {
      if (!a.createdAt) a.createdAt = new Date();
      return a;
    });
    const afterActivity = col.collaboration.activity.length;
    if (afterActivity !== beforeActivity) changed = true;

    // Cap arrays to 500 latest to control growth
    if (col.collaboration.comments.length > 500) {
      col.collaboration.comments = col.collaboration.comments.slice(-500);
      changed = true;
    }
    if (col.collaboration.activity.length > 500) {
      col.collaboration.activity = col.collaboration.activity.slice(-500);
      changed = true;
    }

    if (changed) {
      col.markModified('collaboration');
      await col.save();
      updated += 1;
      console.log(`[migration] Updated collection ${col._id} | comments: ${beforeComments} -> ${afterComments} | activity: ${beforeActivity} -> ${afterActivity}`);
    }
  }

  console.log(`[migration] Completed. Scanned=${scanned}, Updated=${updated}`);
  await mongoose.connection.close();
}

run().catch(err => {
  console.error('[migration] Error:', err);
  process.exitCode = 1;
});


