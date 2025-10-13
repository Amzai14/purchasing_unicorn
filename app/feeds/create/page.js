'use client';

import { useRouter } from 'next/navigation';
import PremiumFeedForm from '../../components/PremiumFeedForm';
import { withAuth } from '../../hooks/useAuth';

function CreateFeedPage() {
  const router = useRouter();

  const handleSuccess = () => {
    router.push('/feeds');
  };

  const handleCancel = () => {
    router.push('/feeds');
  };

  return (
    <div className="p-4 sm:p-6 md:p-8">
      <PremiumFeedForm
        layout="page"
        onSuccess={handleSuccess}
        onClose={handleCancel}
      />
    </div>
  );
}

export default withAuth(CreateFeedPage);
