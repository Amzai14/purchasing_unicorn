import { NextResponse } from 'next/server';
import { auth } from '../../../auth';
import connectDB from '../../lib/mongodb';
import Article from '../../models/Article';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const tenantId = session.user.tenantId || 'default';

    const articles = await Article.find({
      tenantId,
      status: { $ne: 'deleted' }
    })
    .populate('collection', 'name color')
    .sort({ publishedAt: -1, createdAt: -1 })
    .lean();

    return NextResponse.json({ data: articles });
  } catch (error) {
    console.error('Error fetching articles:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
