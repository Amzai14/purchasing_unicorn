'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { withAuth } from '../hooks/useAuth';
import { 
  HomeIcon,
  DesktopIcon,
  PersonIcon,
  LightningBoltIcon,
  ArchiveIcon,
  FileTextIcon
} from '@radix-ui/react-icons';

function SearchPage() {
  const router = useRouter();
  const [hoveredCard, setHoveredCard] = useState(null);

  const famillesAchat = [
    {
      id: 'achats-generaux',
      title: 'Achats Généraux & Services aux Sites',
      description: 'Fournitures, équipements, maintenance et services généraux',
      icon: HomeIcon,
      color: 'from-blue-500 to-blue-600',
      hoverColor: 'hover:from-blue-600 hover:to-blue-700'
    },
    {
      id: 'achats-it-telecoms',
      title: 'Achats IT & Télécoms',
      description: 'Technologies, logiciels, infrastructures et télécommunications',
      icon: DesktopIcon,
      color: 'from-purple-500 to-purple-600',
      hoverColor: 'hover:from-purple-600 hover:to-purple-700'
    },
    {
      id: 'ressources-humaines-formation',
      title: 'Ressources Humaines & Formation',
      description: 'Recrutement, formation, développement des compétences',
      icon: PersonIcon,
      color: 'from-green-500 to-green-600',
      hoverColor: 'hover:from-green-600 hover:to-green-700'
    },
    {
      id: 'marketing-communication',
      title: 'Marketing et Communication',
      description: 'Publicité, événements, communication digitale et print',
      icon: LightningBoltIcon,
      color: 'from-orange-500 to-orange-600',
      hoverColor: 'hover:from-orange-600 hover:to-orange-700'
    },
    {
      id: 'logistique-transport',
      title: 'Logistique & Transport',
      description: 'Supply chain, transport, entreposage et distribution',
      icon: ArchiveIcon,
      color: 'from-indigo-500 to-indigo-600',
      hoverColor: 'hover:from-indigo-600 hover:to-indigo-700'
    },
    {
      id: 'prestations-intellectuelles-experts',
      title: 'Prestations Intellectuelles & Experts',
      description: 'Consulting, expertise, études et conseils spécialisés',
      icon: FileTextIcon,
      color: 'from-red-500 to-red-600',
      hoverColor: 'hover:from-red-600 hover:to-red-700'
    }
  ];

  const handleCardClick = (familleId) => {
    router.push(`/familles-achat/${familleId}`);
  };

  return (
    <div className="h-full bg-white">
      <div className="p-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-light text-gray-900 tracking-tight mb-4">
            Procurement Categories
          </h1>
          <p className="text-xl text-gray-600 font-light max-w-3xl mx-auto">
            Explore procurement categories to access domain-specific intelligence
          </p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {famillesAchat.map((famille) => {
            const IconComponent = famille.icon;
            return (
              <div
                key={famille.id}
                className="relative group cursor-pointer transform transition-all duration-300 hover:scale-105"
                onMouseEnter={() => setHoveredCard(famille.id)}
                onMouseLeave={() => setHoveredCard(null)}
                onClick={() => handleCardClick(famille.id)}
              >
                <div className="bg-white border border-gray-200 rounded-lg p-8 hover:border-gray-300 transition-colors">
                  <div className="flex items-center mb-4">
                    <div className={`p-3 rounded-lg bg-gray-50 mr-4`}>
                      <IconComponent className="w-6 h-6 text-gray-600" />
                    </div>
                    <h3 className="text-lg font-light text-gray-900">
                      {famille.title}
                    </h3>
                  </div>
                  <p className="text-gray-600 font-light leading-relaxed">
                    {famille.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default withAuth(SearchPage);