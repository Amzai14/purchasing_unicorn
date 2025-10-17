'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Rocket, 
  X, 
  Crown, 
  Zap,
  Users,
  Archive,
  Globe,
  BarChart3
} from 'lucide-react';

export default function UpgradePrompt({ 
  message, 
  currentPlan = 'free', 
  requiredPlan = 'pro',
  quotaInfo = null,
  onDismiss = null 
}) {
  const router = useRouter();
  const [isDismissed, setIsDismissed] = useState(false);

  const handleDismiss = () => {
    setIsDismissed(true);
    if (onDismiss) {
      onDismiss();
    }
  };

  const handleUpgrade = () => {
    router.push('/pricing');
  };

  if (isDismissed) {
    return null;
  }

  const getPlanFeatures = (plan) => {
    switch (plan) {
      case 'pro':
        return [
          { icon: Users, text: 'Up to 50 team members' },
          { icon: Archive, text: 'Unlimited collections' },
          { icon: BarChart3, text: 'Advanced analytics' },
          { icon: Zap, text: 'Priority support' }
        ];
      case 'business':
        return [
          { icon: Users, text: 'Unlimited team members' },
          { icon: Globe, text: 'SSO/SAML integration' },
          { icon: Crown, text: 'Dedicated support' },
          { icon: BarChart3, text: 'Audit logs & compliance' }
        ];
      default:
        return [];
    }
  };

  const features = getPlanFeatures(requiredPlan);

  return (
    <Card className="border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 dark:border-amber-800 dark:from-amber-950 dark:to-orange-950">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900 rounded-lg">
              <Rocket className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <CardTitle className="text-lg text-amber-900 dark:text-amber-100">
                Upgrade Required
              </CardTitle>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                {message || `You've reached a limit on your ${currentPlan} plan.`}
              </p>
            </div>
          </div>
          {onDismiss && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              className="text-amber-600 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-200"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {/* Quota Information */}
        {quotaInfo && (
          <div className="mb-4 p-3 bg-white dark:bg-gray-800 rounded-lg border border-amber-200 dark:border-amber-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {quotaInfo.resource}
              </span>
              <Badge variant="destructive">
                {quotaInfo.current} / {quotaInfo.limit}
              </Badge>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div 
                className="bg-amber-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.min((quotaInfo.current / quotaInfo.limit) * 100, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Upgrade Benefits */}
        <div className="mb-4">
          <h4 className="text-sm font-medium text-amber-900 dark:text-amber-100 mb-2">
            Upgrade to {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)} to unlock:
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-200">
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  <span>{feature.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            onClick={handleUpgrade}
            className="flex-1 bg-amber-600 hover:bg-amber-700 text-white"
          >
            <Crown className="h-4 w-4 mr-2" />
            Upgrade to {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)}
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push('/organizations/billing')}
            className="flex-1 border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-600 dark:text-amber-300 dark:hover:bg-amber-900"
          >
            View Current Plan
          </Button>
        </div>

        {/* Additional Info */}
        <p className="text-xs text-amber-600 dark:text-amber-400 mt-3">
          All plans include a 14-day free trial. Cancel anytime.
        </p>
      </CardContent>
    </Card>
  );
}