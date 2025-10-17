'use client';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { ActivityLogIcon, ArrowUpIcon, GlobeIcon, Crosshair1Icon } from '@radix-ui/react-icons';

export default function FeedsChart({ feedsData }) {
  const chartData = [
    {
      name: 'Google News',
      value: feedsData?.googleNews || 0,
      icon: GlobeIcon,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      name: 'RSS Feeds',
      value: feedsData?.rssFeeds || 0,
      icon: ActivityLogIcon,
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      name: 'Market Intelligence',
      value: feedsData?.marketIntel || 0,
      icon: ArrowUpIcon,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    },
    {
      name: 'Custom Sources',
      value: feedsData?.customSources || 0,
      icon: Crosshair1Icon,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50'
    }
  ];

  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card className="border-gray-200">
      <CardHeader>
        <CardTitle className="text-lg font-light text-gray-900">Source Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {chartData.map((item, index) => {
            const IconComponent = item.icon;
            const percentage = total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
            
            return (
              <div key={index} className="flex items-center space-x-4">
                <div className={`p-2 rounded-lg ${item.bgColor}`}>
                  <IconComponent className={`h-4 w-4 ${item.color}`} />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-light text-gray-900">
                      {item.name}
                    </span>
                    <span className="text-sm text-gray-500">
                      {item.value} articles
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1">
                    <div 
                      className={`h-1 rounded-full ${item.color.replace('text-', 'bg-')}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {percentage}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
} 