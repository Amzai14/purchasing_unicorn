'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart3, 
  Users, 
  Building2, 
  TrendingUp, 
  DollarSign,
  Calendar,
  ArrowUp,
  ArrowDown,
  RefreshCw
} from 'lucide-react';

export default function AnalyticsDashboard() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.push('/signin');
      return;
    }
    if (!isAuthLoading && user?.role !== 'superadmin') {
      router.push('/dashboard');
      return;
    }

    fetchAnalytics();
  }, [isAuthenticated, isAuthLoading, user, router]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/analytics');
      const data = await response.json();
      
      if (data.success) {
        setAnalytics(data.data);
      } else {
        console.error('Failed to fetch analytics:', data.error);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAnalytics();
    setRefreshing(false);
  };

  if (isAuthLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-700 dark:text-gray-300">Loading analytics...</p>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-700 dark:text-gray-300">Failed to load analytics data.</p>
      </div>
    );
  }

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  const getGrowthIndicator = (current, previous) => {
    if (!previous || previous === 0) return { icon: null, color: 'text-gray-500', text: 'N/A' };
    
    const growth = ((current - previous) / previous) * 100;
    const isPositive = growth > 0;
    
    return {
      icon: isPositive ? ArrowUp : ArrowDown,
      color: isPositive ? 'text-green-600' : 'text-red-600',
      text: `${Math.abs(growth).toFixed(1)}%`
    };
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BarChart3 className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  Analytics Dashboard
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  Platform metrics and business intelligence
                </p>
              </div>
            </div>
            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              variant="outline"
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Total Organizations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(analytics.organizations.total)}
                </p>
                {(() => {
                  const growth = getGrowthIndicator(analytics.organizations.total, analytics.organizations.previous);
                  const Icon = growth.icon;
                  return (
                    <div className={`flex items-center gap-1 ${growth.color}`}>
                      {Icon && <Icon className="h-4 w-4" />}
                      <span className="text-sm">{growth.text}</span>
                    </div>
                  );
                })()}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {analytics.organizations.active} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Total Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(analytics.users.total)}
                </p>
                {(() => {
                  const growth = getGrowthIndicator(analytics.users.total, analytics.users.previous);
                  const Icon = growth.icon;
                  return (
                    <div className={`flex items-center gap-1 ${growth.color}`}>
                      {Icon && <Icon className="h-4 w-4" />}
                      <span className="text-sm">{growth.text}</span>
                    </div>
                  );
                })()}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {analytics.users.active} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Monthly Recurring Revenue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatCurrency(analytics.revenue.mrr)}
                </p>
                {(() => {
                  const growth = getGrowthIndicator(analytics.revenue.mrr, analytics.revenue.previousMrr);
                  const Icon = growth.icon;
                  return (
                    <div className={`flex items-center gap-1 ${growth.color}`}>
                      {Icon && <Icon className="h-4 w-4" />}
                      <span className="text-sm">{growth.text}</span>
                    </div>
                  );
                })()}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {analytics.revenue.arr && formatCurrency(analytics.revenue.arr)} ARR
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Conversion Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analytics.conversion.freeToPaid}%
                </p>
                {(() => {
                  const growth = getGrowthIndicator(analytics.conversion.freeToPaid, analytics.conversion.previousFreeToPaid);
                  const Icon = growth.icon;
                  return (
                    <div className={`flex items-center gap-1 ${growth.color}`}>
                      {Icon && <Icon className="h-4 w-4" />}
                      <span className="text-sm">{growth.text}</span>
                    </div>
                  );
                })()}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Free to paid
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Subscription Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Subscription Plans
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(analytics.subscriptions.byPlan).map(([plan, count]) => (
                  <div key={plan} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant={plan === 'free' ? 'secondary' : plan === 'pro' ? 'default' : 'destructive'}>
                        {plan.charAt(0).toUpperCase() + plan.slice(1)}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900 dark:text-white">{count}</p>
                      <p className="text-xs text-gray-500">
                        {((count / analytics.organizations.total) * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Growth Metrics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">New Organizations (30d)</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {analytics.growth.newOrganizations30d}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">New Users (30d)</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {analytics.growth.newUsers30d}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Churn Rate</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {analytics.growth.churnRate}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Avg. Team Size</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {analytics.growth.avgTeamSize}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                      {activity.type === 'signup' && <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                      {activity.type === 'upgrade' && <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />}
                      {activity.type === 'organization' && <Building2 className="h-4 w-4 text-purple-600 dark:text-purple-400" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {activity.description}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(activity.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline">
                    {activity.type}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
