'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import PremiumFeedEditForm from '../../../components/PremiumFeedEditForm';
import { getFeedById } from '../../../services/feedManagerService';
import { withAuth } from '../../../hooks/useAuth';

function EditFeedPage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [feed, setFeed] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (id) {
      const fetchFeed = async () => {
        try {
          setLoading(true);
          const feedData = await getFeedById(id);
          setFeed(feedData);
          setError(null);
        } catch (err) {
          setError('Failed to fetch feed data.');
          console.error(err);
        } finally {
          setLoading(false);
        }
      };
      fetchFeed();
    }
  }, [id]);

  const handleSuccess = () => {
    router.push('/feeds');
  };

  const handleCancel = () => {
    router.push('/feeds');
  };

  if (loading) {
    return <div className="p-4 sm:p-6 md:p-8 text-center">Chargement...</div>;
  }

  if (error) {
    return <div className="p-4 sm:p-6 md:p-8 text-center text-red-600">{error}</div>;
  }

  if (!feed) {
    return <div className="p-4 sm:p-6 md:p-8 text-center">Feed not found.</div>;
  }

  return (
    <div className="p-4 sm:p-6 md:p-8">
      <PremiumFeedEditForm
        feed={feed}
        layout="page"
        onSuccess={handleSuccess}
        onClose={handleCancel}
        onFeedUpdated={handleSuccess}
        onFeedDeleted={handleSuccess}
      />
    </div>
  );
}

export default withAuth(EditFeedPage);
