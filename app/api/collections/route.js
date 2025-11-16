import { NextResponse } from 'next/server';
import { auth } from '../../../auth';
import connectDB from '../../lib/mongodb';
import Collection from '../../models/Collection';
import CollectionCategory from '../../models/CollectionCategory';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const tenantId = session.user.tenantId || 'default';

    const collections = await Collection.find({
      tenantId,
      owner: session.user.id,
      status: { $ne: 'deleted' }
    })
    .populate('category', 'name color icon')
    .populate('parentCollection', 'name color')
    .sort({ updatedAt: -1 })
    .lean({ virtuals: true });

    return NextResponse.json({ data: collections });
  } catch (error) {
    console.error('Error fetching collections:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, color, category, parentCollection, isPublic = false } = body;

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    await connectDB();
    const tenantId = session.user.tenantId || 'default';

    const collection = new Collection({
      name,
      description,
      color: color || '#3b82f6',
      category,
      parentCollection,
      isPublic,
      owner: session.user.id,
      tenantId,
      status: 'active'
    });

    await collection.save();

    return NextResponse.json({ data: collection }, { status: 201 });
  } catch (error) {
    console.error('Error creating collection:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}