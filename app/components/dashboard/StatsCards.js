'use client';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { LightningBoltIcon, CheckCircledIcon, ClockIcon, ActivityLogIcon } from '@radix-ui/react-icons';

export default function StatsCards({ stats }) {
  const cards = [
    {
      title: 'Active Articles',
      value: stats?.totalArticles || 0,
      icon: ActivityLogIcon,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      title: 'Monitored Sources',
      value: stats?.totalFeeds || 0,
      icon: CheckCircledIcon,
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      title: 'Unread Articles',
      value: stats?.unreadArticles || 0,
      icon: ClockIcon,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50'
    },
    {
      title: 'Daily Insights',
      value: stats?.dailyInsights || 0,
      icon: LightningBoltIcon,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    }
  ];

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card, index) => {
        const IconComponent = card.icon;
        return (
          <Card key={index} className="border-gray-200 hover:border-gray-300 transition-colors">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-light text-gray-600">
                {card.title}
              </CardTitle>
              <div className={`p-2 rounded-lg ${card.bgColor}`}>
                <IconComponent className={`h-4 w-4 ${card.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-light text-gray-900">
                {card.value.toLocaleString()}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
} 