'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CheckIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { getPlan, formatPrice } from '@/config/plans';

export default function BillingPage() {
  const router = useRouter();
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const [openingPortal, setOpeningPortal] = useState(false);

  useEffect(() => {
    fetchOrganization();
  }, []);

  const fetchOrganization = async () => {
    try {
      const response = await fetch('/api/organizations');
      const data = await response.json();
      
      if (data.success && data.data.length > 0) {
        setOrganization(data.data[0]);
      }
    } catch (error) {
      console.error('Error fetching organization:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async () => {
    setUpgrading(true);
    try {
      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planId: 'pro',
          billingCycle: 'monthly',
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Failed to start checkout');
      }
    } catch (error) {
      console.error('Error creating checkout session:', error);
      alert('An error occurred. Please try again.');
    } finally {
      setUpgrading(false);
    }
  };

  const handleManageBilling = async () => {
    setOpeningPortal(true);
    try {
      const response = await fetch('/api/stripe/customer-portal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          returnUrl: window.location.href,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Failed to open billing portal');
      }
    } catch (error) {
      console.error('Error opening customer portal:', error);
      alert('An error occurred. Please try again.');
    } finally {
      setOpeningPortal(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading billing information...</p>
        </div>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ExclamationTriangleIcon className="h-12 w-12 text-yellow-500 mx-auto" />
          <h2 className="mt-4 text-xl font-semibold text-gray-900">Organization not found</h2>
          <p className="mt-2 text-gray-600">Please contact support if this issue persists.</p>
        </div>
      </div>
    );
  }

  const currentPlan = getPlan(organization.subscriptionPlan);
  const isFreePlan = organization.subscriptionPlan === 'free';
  const isActive = organization.subscriptionStatus === 'active';

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Billing & Subscription</h1>
          <p className="mt-2 text-gray-600">
            Manage your subscription and billing information
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Current Plan */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Current Plan</h2>
                  <p className="text-gray-600">{currentPlan.description}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-900">
                    {formatPrice(currentPlan.price.monthly)}
                  </div>
                  <div className="text-sm text-gray-600">per month</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <div className="text-sm text-gray-600">Status</div>
                  <div className={`font-medium ${
                    isActive ? 'text-green-600' : 'text-yellow-600'
                  }`}>
                    {isActive ? 'Active' : organization.subscriptionStatus}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-600">Plan</div>
                  <div className="font-medium text-gray-900">{currentPlan.name}</div>
                </div>
              </div>

              {isFreePlan ? (
                <button
                  onClick={handleUpgrade}
                  disabled={upgrading}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                >
                  {upgrading ? 'Processing...' : 'Upgrade to Pro'}
                </button>
              ) : (
                <button
                  onClick={handleManageBilling}
                  disabled={openingPortal}
                  className="w-full bg-gray-900 text-white py-2 px-4 rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50"
                >
                  {openingPortal ? 'Opening...' : 'Manage Billing'}
                </button>
              )}
            </div>

            {/* Usage Stats */}
            <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Usage This Month</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Team Members</span>
                    <span className="text-gray-900">
                      {organization.usage?.usersCount || 0} / {currentPlan.quotas.maxUsers === -1 ? '∞' : currentPlan.quotas.maxUsers}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ 
                        width: `${Math.min(100, ((organization.usage?.usersCount || 0) / (currentPlan.quotas.maxUsers === -1 ? 1 : currentPlan.quotas.maxUsers)) * 100)}%` 
                      }}
                    ></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Feeds</span>
                    <span className="text-gray-900">
                      {organization.usage?.feedsCount || 0} / {currentPlan.quotas.maxFeeds === -1 ? '∞' : currentPlan.quotas.maxFeeds}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-green-600 h-2 rounded-full" 
                      style={{ 
                        width: `${Math.min(100, ((organization.usage?.feedsCount || 0) / (currentPlan.quotas.maxFeeds === -1 ? 1 : currentPlan.quotas.maxFeeds)) * 100)}%` 
                      }}
                    ></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Collections</span>
                    <span className="text-gray-900">
                      {organization.usage?.collectionsCount || 0} / {currentPlan.quotas.maxCollections === -1 ? '∞' : currentPlan.quotas.maxCollections}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-purple-600 h-2 rounded-full" 
                      style={{ 
                        width: `${Math.min(100, ((organization.usage?.collectionsCount || 0) / (currentPlan.quotas.maxCollections === -1 ? 1 : currentPlan.quotas.maxCollections)) * 100)}%` 
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Plan Features */}
          <div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Plan Features</h3>
              <ul className="space-y-3">
                {currentPlan.features.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <CheckIcon className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                    <span className="text-sm text-gray-600">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            {isFreePlan && (
              <div className="mt-6 bg-blue-50 rounded-lg p-6">
                <h4 className="text-lg font-semibold text-blue-900 mb-2">Ready to upgrade?</h4>
                <p className="text-blue-700 text-sm mb-4">
                  Unlock more features and higher limits with our Pro plan.
                </p>
                <button
                  onClick={() => router.push('/pricing')}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700"
                >
                  View All Plans
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
