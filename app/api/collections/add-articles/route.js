import { NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import connectDB from '../../../lib/mongodb';
import Collection from '../../../models/Collection';
import Article from '../../../models/Article';

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { articleIds, collectionId } = body;

    if (!articleIds || !Array.isArray(articleIds) || articleIds.length === 0) {
      return NextResponse.json({ error: 'Article IDs are required' }, { status: 400 });
    }

    if (!collectionId) {
      return NextResponse.json({ error: 'Collection ID is required' }, { status: 400 });
    }

    await connectDB();
    const tenantId = session.user.tenantId || 'default';

    // Verify collection exists and user has access
    const collection = await Collection.findOne({
      _id: collectionId,
      tenantId,
      owner: session.user.id,
      status: { $ne: 'deleted' }
    });

    if (!collection) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    // Update articles to add them to the collection
    const result = await Article.updateMany(
      {
        _id: { $in: articleIds },
        tenantId,
        status: { $ne: 'deleted' }
      },
      {
        $set: {
          collection: collectionId,
          updatedAt: new Date()
        }
      }
    );

    // Update collection's articles array
    await Collection.findByIdAndUpdate(
      collectionId,
      {
        $addToSet: { articles: { $each: articleIds } },
        $set: { updatedAt: new Date() }
      }
    );

    return NextResponse.json({ 
      success: true, 
      message: `${result.modifiedCount} articles added to collection`,
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error adding articles to collection:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
