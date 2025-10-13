'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { withAuth } from '../../../hooks/useAuth';
import PremiumFeedForm from '../../../components/PremiumFeedForm';
import { getFamilleAchatBySlug } from '../../../services/familleAchatService';

function AddFeedToFamillePage() {
  const router = useRouter();
  const params = useParams();
  const { slug } = params;

  const [familleAchat, setFamilleAchat] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (slug) {
      const fetchFamille = async () => {
        try {
          setIsLoading(true);
          const famille = await getFamilleAchatBySlug(slug);
          setFamilleAchat(famille);
        } catch (err) {
          setError('Failed to load famille d\'achat data.');
          console.error(err);
        } finally {
          setIsLoading(false);
        }
      };
      fetchFamille();
    }
  }, [slug]);

  const handleSuccess = () => {
    router.push(`/familles-achat/${slug}`);
  };

  const handleCancel = () => {
    router.push(`/familles-achat/${slug}`);
  };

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
      <PremiumFeedForm
        layout="page"
        onSuccess={handleSuccess}
        onClose={handleCancel}
        initialData={{ familleAchat: familleAchat._id }}
      />
    </div>
  );
}

export default withAuth(AddFeedToFamillePage);
