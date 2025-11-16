import { NextResponse } from 'next/server';
import { auth } from '../../../auth';
import connectDB from '../../lib/mongodb';
import Collection from '../../models/Collection';
import Article from '../../models/Article';

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { articleId, collectionIds } = body;

    if (!articleId || !collectionIds || !Array.isArray(collectionIds)) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 });
    }

    await connectDB();
    const tenantId = session.user.tenantId || 'default';

    // Verify article exists and user has access
    const article = await Article.findOne({
      _id: articleId,
      tenantId,
      status: { $ne: 'deleted' }
    });

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    // Verify collections exist and user has access
    const collections = await Collection.find({
      _id: { $in: collectionIds },
      tenantId,
      owner: session.user.id,
      status: 'active'
    });

    if (collections.length !== collectionIds.length) {
      return NextResponse.json({ error: 'Some collections not found or access denied' }, { status: 403 });
    }

    // Add article to collections
    const updatePromises = collections.map(collection => {
      // Check if article is already in collection
      if (!collection.articles.includes(articleId)) {
        return Collection.findByIdAndUpdate(
          collection._id,
          { 
            $addToSet: { articles: articleId },
            $inc: { articlesCount: 1 },
            updatedAt: new Date()
          },
          { new: true }
        );
      }
      return Promise.resolve(collection);
    });

    await Promise.all(updatePromises);

    return NextResponse.json({ 
      success: true, 
      message: `Article added to ${collections.length} collection${collections.length !== 1 ? 's' : ''}` 
    });
  } catch (error) {
    console.error('Error adding article to collections:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

