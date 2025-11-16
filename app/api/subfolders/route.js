import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Collection } from '@/models/Collection';

export async function GET() {
  try {
    await connectDB();
    
    const subfolders = await Collection.find({ 
      parentCollection: { $exists: true } 
    }).populate('category').populate('parentCollection');
    
    return NextResponse.json({ data: subfolders });
  } catch (error) {
    console.error('Error fetching subfolders:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await connectDB();
    
    const { name, description, color, parentCollectionId, categoryId } = await request.json();
    
    if (!name || !parentCollectionId) {
      return NextResponse.json({ error: 'Name and parent collection ID are required' }, { status: 400 });
    }
    
    const subfolder = new Collection({
      name,
      description,
      color,
      category: categoryId,
      parentCollection: parentCollectionId,
      isPublic: false,
      tenantId: 'a', // TODO: Get from session
      owner: '68fa83df7c164ed40b605936', // TODO: Get from session
      slug: `${name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      articles: [],
      sharing: { isPublic: false, publicAccess: 'view', sharedWith: [] },
      collaboration: { comments: [], activity: [] },
      settings: { allowComments: true, allowAnnotations: true, autoArchive: false, archiveAfterDays: 90, maxArticles: 1000 },
      tags: [],
      icon: 'folder',
      priority: 'medium',
      stats: { totalArticles: 0, totalViews: 0, totalShares: 0, lastModified: new Date() },
      newsletter: { enabled: false, frequency: 'weekly', subscribers: [] },
      status: 'active',
      visibility: 'private'
    });
    
    await subfolder.save();
    
    return NextResponse.json({ data: subfolder });
  } catch (error) {
    console.error('Error creating subfolder:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
