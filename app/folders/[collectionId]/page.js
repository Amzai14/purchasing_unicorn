import { Suspense } from 'react';
import { auth } from '../../../auth';
import connectDB from '../../lib/mongodb';
import Collection from '../../models/Collection';
import Article from '../../models/Article';
import CollectionArticlesClient from '../../components/CollectionArticlesClient';

export default async function CollectionPage({ params }) {
  const session = await auth();
  
  if (!session?.user?.id) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Accès non autorisé</h1>
          <p className="text-gray-600">Vous devez être connecté pour accéder à cette page.</p>
        </div>
      </div>
    );
  }

  let collection = null;
  let articles = [];

  try {
    await connectDB();
    const tenantId = session.user.tenantId || 'default';

    // Fetch collection
    collection = await Collection.findOne({
      _id: params.collectionId,
      tenantId,
      owner: session.user.id,
      status: 'active'
    })
    .populate('category', 'name color icon')
    .lean();

    if (!collection) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Collection non trouvée</h1>
            <p className="text-gray-600">Cette collection n'existe pas ou vous n'y avez pas accès.</p>
          </div>
        </div>
      );
    }

    // Fetch articles in collection
    if (collection.articles && collection.articles.length > 0) {
      articles = await Article.find({
        _id: { $in: collection.articles },
        tenantId,
        status: { $ne: 'deleted' }
      })
      .sort({ publishedAt: -1 })
      .lean();
    }

  } catch (error) {
    console.error('Error fetching collection data:', error);
  }

  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    }>
      <CollectionArticlesClient 
        collection={collection}
        articles={articles}
        user={session.user}
      />
    </Suspense>
  );
}

