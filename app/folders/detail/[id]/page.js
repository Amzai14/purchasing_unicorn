import { notFound } from 'next/navigation';
import connectDB from '@/lib/mongodb';
import { Collection } from '@/models/Collection';
import FolderDetailClient from './FolderDetailClient';

export default async function FolderPage({ params }) {
  try {
    await connectDB();
    
    const folder = await Collection.findById(params.id)
      .populate('category')
      .populate('articles');
    
    if (!folder) {
      notFound();
    }
    
    // Get subfolders for this folder
    const subfolders = await Collection.find({
      parentCollection: params.id,
      status: { $ne: 'deleted' }
    })
    .populate('category')
    .sort({ updatedAt: -1 });
    
    return <FolderDetailClient folder={folder} subfolders={subfolders} />;
  } catch (error) {
    console.error('Error fetching folder:', error);
    notFound();
  }
}
