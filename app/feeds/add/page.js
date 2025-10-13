'use client';

import { useRouter } from 'next/navigation';
import PremiumRouteGuard from '../../components/PremiumRouteGuard';
import PremiumFeedForm from '../../components/PremiumFeedForm';

function AddFeedContent() {
  const router = useRouter();

  const handleSuccess = () => {
    router.push('/feeds');
  };

  const handleClose = () => {
    router.push('/feeds');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <PremiumFeedForm
          onClose={handleClose}
          onSuccess={handleSuccess}
          onFeedAdded={() => {
            // Le feed sera ajouté via le service
            console.log('Feed ajouté avec succès');
          }}
        />
      </div>
    </div>
  );
}

export default function AddFeedPage() {
  return (
    <PremiumRouteGuard>
      <AddFeedContent />
    </PremiumRouteGuard>
  );
}