'use client';

import SubscribeButton from '../components/SubscribeButton';
import { useRouter } from 'next/navigation';

export default function SubscribePage() {
  const router = useRouter();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <h1 className="text-3xl font-bold mb-4 text-gray-900 dark:text-white">Abonnement Premium</h1>
      <p className="mb-8 text-gray-600 dark:text-gray-300 max-w-xl text-center">
        Bénéficiez de quotas étendus, de fonctionnalités avancées et d’un support prioritaire en vous abonnant à notre offre premium.
      </p>
      <SubscribeButton />
      <button onClick={() => router.back()} className="mt-6 text-sm text-blue-600 hover:underline">Retour</button>
    </div>
  );
} 