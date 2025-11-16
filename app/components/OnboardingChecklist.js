'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTenant } from '@/contexts/TenantContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  CheckCircle, 
  ArrowRight, 
  X,
  Plus,
  Users,
  Archive,
  Search,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function OnboardingChecklist({ className = '' }) {
  const router = useRouter();
  const { tenantInfo } = useTenant();
  const [isDismissed, setIsDismissed] = useState(false);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [loading, setLoading] = useState(true);

  const onboardingSteps = [
    {
      id: 'create_feed',
      title: 'Create your first intelligence source',
      description: 'Set up a feed to monitor news and updates for your procurement categories',
      icon: Plus,
      href: '/feeds/create',
      action: 'Create Feed'
    },
    {
      id: 'create_collection',
      title: 'Organize with collections',
      description: 'Create collections to group related feeds and articles together',
      icon: Archive,
      href: '/collections/create',
      action: 'Create Collection'
    },
    {
      id: 'invite_teammate',
      title: 'Invite your team',
      description: 'Add team members to collaborate on procurement intelligence',
      icon: Users,
      href: '/organizations/team',
      action: 'Invite Team'
    },
    {
      id: 'explore_categories',
      title: 'Explore procurement categories',
      description: 'Browse predefined categories to find relevant intelligence sources',
      icon: Search,
      href: '/familles-achat',
      action: 'Explore Categories'
    }
  ];

  useEffect(() => {
    // Check if user has dismissed the checklist
    if (typeof window !== 'undefined') {
      const dismissed = localStorage.getItem('onboarding-checklist-dismissed');
      if (dismissed === 'true') {
        setIsDismissed(true);
      }
    }

    // Check completed steps based on user activity
    checkCompletedSteps();
  }, [tenantInfo]);

  const checkCompletedSteps = async () => {
    try {
      const completed = [];
      
      // Check if user has created feeds
      const feedsResponse = await fetch('/api/feeds');
      if (feedsResponse.ok) {
        const feedsData = await feedsResponse.json();
        if (feedsData.success && feedsData.data && feedsData.data.length > 0) {
          completed.push('create_feed');
        }
      }

      // Check if user has created collections
      const collectionsResponse = await fetch('/api/collections');
      if (collectionsResponse.ok) {
        const collectionsData = await collectionsResponse.json();
        if (collectionsData.success && collectionsData.data && collectionsData.data.length > 0) {
          completed.push('create_collection');
        }
      }

      // Check if user has invited team members (if they have more than 1 member)
      if (tenantInfo?.organization?.usage?.usersCount > 1) {
        completed.push('invite_teammate');
      }

      // Check if user has explored categories (this is harder to track, so we'll mark it as completed if they've done other steps)
      if (completed.length >= 2) {
        completed.push('explore_categories');
      }

      setCompletedSteps(completed);
    } catch (error) {
      console.error('Error checking completed steps:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('onboarding-checklist-dismissed', 'true');
    }
  };

  const handleStepClick = (step) => {
    router.push(step.href);
  };

  const getCompletionPercentage = () => {
    return Math.round((completedSteps.length / onboardingSteps.length) * 100);
  };

  const isAllCompleted = completedSteps.length === onboardingSteps.length;

  // Don't show if dismissed or if all steps are completed
  if (isDismissed || isAllCompleted || loading) {
    return null;
  }

  // Don't show for superadmins or if no organization
  if (!tenantInfo?.organization || tenantInfo?.user?.role === 'superadmin') {
    return null;
  }

  return (
    <Card className={cn('flex h-full w-full flex-col border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950', className)}>
      <CardHeader className="flex-none pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <CardTitle className="text-lg text-blue-900 dark:text-blue-100">
                Welcome to AchatNews!
              </CardTitle>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Complete these steps to get the most out of your organization
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col overflow-hidden">
        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
              Progress
            </span>
            <span className="text-sm text-blue-700 dark:text-blue-300">
              {completedSteps.length} of {onboardingSteps.length} completed
            </span>
          </div>
          <Progress 
            value={getCompletionPercentage()} 
            className="w-full"
          />
        </div>

        {/* Steps */}
        <div className="flex-1 space-y-3 overflow-y-auto pr-1">
          {onboardingSteps.map((step) => {
            const isCompleted = completedSteps.includes(step.id);
            const Icon = step.icon;
            
            return (
              <Card
                key={step.id}
                className={`transition-all cursor-pointer ${
                  isCompleted 
                    ? 'bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800' 
                    : 'bg-white border-blue-200 hover:border-blue-300 dark:bg-gray-800 dark:border-blue-700 dark:hover:border-blue-600'
                }`}
                onClick={() => !isCompleted && handleStepClick(step)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      <Checkbox 
                        checked={isCompleted}
                        readOnly
                        className="data-[state=checked]:bg-green-600"
                      />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                        <h4 className={`text-sm font-medium ${
                          isCompleted 
                            ? 'text-green-900 dark:text-green-100' 
                            : 'text-gray-900 dark:text-white'
                        }`}>
                          {step.title}
                        </h4>
                        {isCompleted && (
                          <Badge variant="secondary" className="text-xs">
                            Completed
                          </Badge>
                        )}
                      </div>
                      <p className={`text-xs ${
                        isCompleted 
                          ? 'text-green-700 dark:text-green-300' 
                          : 'text-gray-600 dark:text-gray-400'
                      }`}>
                        {step.description}
                      </p>
                    </div>
                    
                    {!isCompleted && (
                      <div className="flex-shrink-0">
                        <Button size="sm" variant="outline" className="text-xs">
                          {step.action}
                          <ArrowRight className="h-3 w-3 ml-1" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Completion Message */}
        {isAllCompleted && (
          <Card className="mt-4 border-green-200 bg-green-100 dark:border-green-800 dark:bg-green-900">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                <p className="text-sm font-medium text-green-900 dark:text-green-100">
                  Congratulations! You've completed the onboarding checklist.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}
