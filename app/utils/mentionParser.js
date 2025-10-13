import { User } from '../models/User.js';
import connectDB from '../lib/mongodb.js';

/**
 * Parse mentions from comment text and find corresponding users
 * @param {string} text - The comment text containing @mentions
 * @param {string} collectionId - The collection ID for context
 * @param {string} currentUserId - The current user ID
 * @returns {Promise<{mentions: Array, processedText: string}>}
 */
export async function parseMentions(text, collectionId, currentUserId) {
  console.log('[mentionParser.parseMentions] Starting mention parsing:', { 
    textLength: text?.length, 
    collectionId,
    currentUserId,
    textPreview: text?.substring(0, 100) 
  });

  if (!text || typeof text !== 'string') {
    console.log('[mentionParser.parseMentions] Invalid text input, returning empty mentions');
    return { mentions: [], processedText: text || '' };
  }

  // Regex to match @username patterns (email-like or names)
  const mentionRegex = /@([a-zA-Z0-9._%+-]+(?:@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})?|[a-zA-ZÀ-ÿ.'-]+)/g;
  const mentions = [];
  let match;
  let processedText = text;

  // Find all @mentions in the text
  while ((match = mentionRegex.exec(text)) !== null) {
    const username = match[1];
    const position = match.index;
    const length = match[0].length; // Length of "@username"

    mentions.push({
      username,
      position,
      length,
      originalMatch: match[0]
    });
  }

  console.log('[mentionParser.parseMentions] Found mentions in text:', mentions.map(m => ({ 
    username: m.username, 
    position: m.position, 
    originalMatch: m.originalMatch 
  })));

  if (mentions.length === 0) {
    console.log('[mentionParser.parseMentions] No mentions found, returning empty result');
    return { mentions: [], processedText: text };
  }

  try {
    await connectDB();

    // Get mentionable users for this collection
    const mentionableUsers = await getMentionableUsers(collectionId, currentUserId);
    console.log('[mentionParser.parseMentions] Found mentionable users:', mentionableUsers.map(u => ({ 
      id: u.id, 
      email: u.email, 
      fullName: u.fullName 
    })));

    // Build lookup map using only email (case-insensitive exact) and fullName (case-insensitive exact)
    const userMap = new Map();
    mentionableUsers.forEach(user => {
      const email = user.email?.toLowerCase();
      const fullName = user.fullName?.toLowerCase();

      if (email) userMap.set(email, user);
      if (fullName && fullName.trim()) userMap.set(fullName.trim(), user);
    });

    console.log('[mentionParser.parseMentions] Created user map with keys:', Array.from(userMap.keys()));

    // Get unique usernames to search for
    const usernames = [...new Set(mentions.map(m => (m.username || '').toString()))];
    console.log('[mentionParser.parseMentions] Searching for usernames:', usernames);

    // Helper function to escape regex special characters
    const escapeRegExp = (string) => {
      return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    };

    // Create case-insensitive regex patterns for email matching
    const emailRegexes = usernames.map(username => ({
      email: { $regex: new RegExp('^' + escapeRegExp(username) + '$', 'i') }
    }));
    
    // Find users by email (case-insensitive) or firstName/lastName with case-insensitive regex
    const users = await User.find({
      $or: [
        ...emailRegexes,
        { firstName: { $in: usernames.map(u => new RegExp('^' + escapeRegExp(u) + '$', 'i')) } },
        { lastName: { $in: usernames.map(u => new RegExp('^' + escapeRegExp(u) + '$', 'i')) } },
      ]
    }).select('_id firstName lastName email');
    
    console.log('[mentionParser.parseMentions] Database query executed, found users:', users.map(u => ({ 
      id: u._id, 
      email: u.email, 
      name: `${u.firstName} ${u.lastName}` 
    })));

    // Process mentions and find corresponding users
    const validMentions = [];
    let textOffset = 0;

    mentions.forEach((mention, index) => {
      const username = mention.username.toLowerCase();
      const user = userMap.get(username);

      console.log('[mentionParser.parseMentions] Processing mention', index + 1, ':', { 
        originalUsername: mention.username,
        lowercaseUsername: username, 
        found: !!user,
        userId: user?.id 
      });

      if (user) {
        const validMention = {
          user: user.id,
          position: mention.position - textOffset,
          length: mention.length
        };
        validMentions.push(validMention);
        console.log('[mentionParser.parseMentions] Added valid mention:', validMention);
      } else {
        console.log('[mentionParser.parseMentions] User not found for mention (skipped due to not being in allowed set):', username);
        // If user not found, keep the original @username in the text
        // No text offset adjustment needed
      }
    });

    console.log('[mentionParser.parseMentions] Final result:', { 
      validMentionsCount: validMentions.length,
      validMentions: validMentions.map(m => ({ userId: m.user, position: m.position, length: m.length }))
    });

    return {
      mentions: validMentions,
      processedText: text
    };

  } catch (error) {
    console.error('[mentionParser.parseMentions] Error:', error);
    return { mentions: [], processedText: text };
  }
}

/**
 * Get users that can be mentioned in a collection
 * @param {string} collectionId - The collection ID
 * @param {string} currentUserId - The current user ID
 * @returns {Promise<Array>} Array of users that can be mentioned
 */
export async function getMentionableUsers(collectionId, currentUserId) {
  try {
    await connectDB();
    
    // Import Collection model here to avoid circular dependency
    const { Collection } = await import('../models/Collection.js');
    
    const collection = await Collection.findById(collectionId)
      .populate('owner', 'firstName lastName email')
      .populate('sharing.sharedWith.user', 'firstName lastName email');

    if (!collection) {
      return [];
    }

    const mentionableUsers = new Map();

    // Add collection owner
    if (collection.owner) {
      mentionableUsers.set(collection.owner._id.toString(), {
        id: collection.owner._id,
        firstName: collection.owner.firstName,
        lastName: collection.owner.lastName,
        email: collection.owner.email,
        fullName: `${collection.owner.firstName} ${collection.owner.lastName}`.trim()
      });
    }

    // Add shared users
    if (collection.sharing?.sharedWith) {
      collection.sharing.sharedWith.forEach(share => {
        if (share.user && share.user._id) {
          const userId = share.user._id.toString();
          if (!mentionableUsers.has(userId)) {
            mentionableUsers.set(userId, {
              id: share.user._id,
              firstName: share.user.firstName,
              lastName: share.user.lastName,
              email: share.user.email,
              fullName: `${share.user.firstName} ${share.user.lastName}`.trim()
            });
          }
        }
      });
    }

    // Remove current user from results
    mentionableUsers.delete(currentUserId);

    return Array.from(mentionableUsers.values());

  } catch (error) {
    console.error('[mentionParser.getMentionableUsers] Error:', error);
    return [];
  }
}
