'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { withAuth } from '../../hooks/useAuth';
import { getFamilleAchatBySlug } from '../../services/familleAchatService';
import { getFeedsByFamilleAchat } from '../../services/feedManagerService';
import { PlusIcon, Pencil1Icon, TrashIcon } from '@radix-ui/react-icons';

function FamilleAchatPage() {
  const router = useRouter();
  const params = useParams();
  const { slug } = params;

  const [familleAchat, setFamilleAchat] = useState(null);
  const [feeds, setFeeds] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (slug) {
      const fetchData = async () => {
        try {
          setIsLoading(true);
          const famille = await getFamilleAchatBySlug(slug);
          setFamilleAchat(famille);
          if (famille) {
            const familleFeeds = await getFeedsByFamilleAchat(famille._id);
            setFeeds(familleFeeds);
          }
        } catch (err) {
          setError('Failed to load data.');
          console.error(err);
        } finally {
          setIsLoading(false);
        }
      };
      fetchData();
    }
  }, [slug]);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div className="text-red-500">{error}</div>;
  }

  if (!familleAchat) {
    return <div>Famille d'achat not found.</div>;
  }

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">{familleAchat.title}</h1>
          <p className="text-gray-600">{familleAchat.description}</p>
        </div>
        <button
          onClick={() => router.push(`/familles-achat/${slug}/add-feed`)}
          className="bg-gray-900 hover:bg-gray-800 text-white px-6 py-2 rounded-lg font-light transition-colors flex items-center"
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          Add Sous-Famille
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {feeds.map((feed) => (
          <div key={feed._id} className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex justify-between items-start">
              <h3 className="text-xl font-semibold mb-2">{feed.title}</h3>
              <div className="flex space-x-2">
                <button onClick={() => router.push(`/feeds/edit/${feed._id}`)} className="p-1 hover:bg-gray-100 rounded">
                  <Pencil1Icon className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-gray-600 mb-4">{feed.description}</p>
            {/* Article previews would go here */}
          </div>
        ))}
      </div>
    </div>
  );
}

export default withAuth(FamilleAchatPage);
