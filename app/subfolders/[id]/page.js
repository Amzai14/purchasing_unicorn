import { notFound } from 'next/navigation';
import connectDB from '@/lib/mongodb';
import { Collection } from '@/models/Collection';
import SubfolderDetailClient from './SubfolderDetailClient';

export default async function SubfolderPage({ params }) {
  try {
    await connectDB();
    
    const subfolder = await Collection.findById(params.id)
      .populate('category')
      .populate('parentCollection')
      .populate('articles');
    
    if (!subfolder) {
      notFound();
    }
    
    return <SubfolderDetailClient subfolder={subfolder} />;
  } catch (error) {
    console.error('Error fetching subfolder:', error);
    notFound();
  }
}
