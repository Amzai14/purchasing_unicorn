import { NextResponse } from 'next/server';
import { auth } from '../../../auth';
import connectDB from '../../lib/mongodb';
import CollectionCategory from '../../models/CollectionCategory';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const tenantId = session.user.tenantId || 'default';

    const categories = await CollectionCategory.find({
      tenantId,
      owner: session.user.id,
      status: 'active'
    })
    .populate('collections', 'name description color icon articlesCount')
    .sort({ order: 1, createdAt: 1 })
    .lean();

    return NextResponse.json({ data: categories });
  } catch (error) {
    console.error('Error fetching categories:', error);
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
    const { name, description, color, icon, order } = body;

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    await connectDB();
    const tenantId = session.user.tenantId || 'default';

    const category = new CollectionCategory({
      name,
      description,
      color: color || '#3b82f6',
      icon: icon || '📁',
      order: order || 0,
      owner: session.user.id,
      tenantId,
      status: 'active'
    });

    await category.save();

    return NextResponse.json({ data: category }, { status: 201 });
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}