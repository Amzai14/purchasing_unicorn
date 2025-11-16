import { Suspense } from 'react';
import { auth } from '../../auth';
import connectDB from '../lib/mongodb';
import { Collection } from '../models/Collection';
import FoldersClient from '../components/FoldersClient';
import { Loader2 } from 'lucide-react';

const LoadingSpinner = () => (
  <div className="flex items-center justify-center h-screen">
    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
  </div>
);

export default async function FoldersPage() {
  const session = await auth();
  
  if (!session?.user?.id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Accès non autorisé</h1>
          <p className="text-gray-600">Vous devez être connecté pour accéder à cette page.</p>
        </div>
      </div>
    );
  }

  let folders = [];

  try {
    await connectDB();
    
    const tenantId = session.user.tenantId || 'default';
    
    // Fetch all collections (folders and subfolders)
    // We'll separate them in the client component
    folders = await Collection.find({
      tenantId,
      owner: session.user.id,
      status: { $ne: 'deleted' }
    })
    .sort({ updatedAt: -1 })
    .lean({ virtuals: true });

    // Convert MongoDB objects to plain objects
    folders = folders.map(folder => ({
      ...folder,
      _id: folder._id.toString(),
      parentCollection: folder.parentCollection?.toString() || null,
      category: folder.category ? {
        ...folder.category,
        _id: folder.category._id?.toString()
      } : null
    }));

  } catch (error) {
    console.error('Error fetching folders data:', error);
    folders = [];
  }

  return (
    <Suspense fallback={<LoadingSpinner />}>
      <FoldersClient initialFolders={folders} />
    </Suspense>
  );
}
