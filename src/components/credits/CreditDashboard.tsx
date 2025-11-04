import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  CurrencyDollarIcon,
  ChartBarIcon,
  ClockIcon,
  StarIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  CreditCardIcon,
  BoltIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'react-hot-toast';
import CreditPackages from './CreditPackages';
import CreditHistory from './CreditHistory';

interface CreditBalance {
  credit_balance: number;
  monthly_allocation: number;
  subscription_tier: string;
  last_credit_renewal: string;
}

interface CreditStats {
  total_spent: number;
  this_month_spent: number;
  most_used_feature: string;
  credits_saved: number;
  usage_trend: 'up' | 'down' | 'stable';
}

export default function CreditDashboard() {
  const { user } = useAuth();
  const [balance, setBalance] = useState<CreditBalance | null>(null);
  const [stats, setStats] = useState<CreditStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'packages' | 'history'>('overview');

  useEffect(() => {
    if (user) {
      fetchCreditData();
    }
  }, [user]);

  const fetchCreditData = async () => {
    try {
      setLoading(true);
      
      // Fetch credit balance
      const balanceResponse = await fetch(`/api/credits/balance?user_id=${user?.id}`);
      if (balanceResponse.ok) {
        const balanceData = await balanceResponse.json();
        setBalance(balanceData);
      }

      // Fetch credit stats
      const statsResponse = await fetch(`/api/credits/stats?user_id=${user?.id}`);
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData.stats);
      }
    } catch (error) {
      console.error('Error fetching credit data:', error);
      toast.error('Failed to load credit information');
    } finally {
      setLoading(false);
    }
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'starter':
        return 'bg-blue-100 text-blue-800';
      case 'pro':
        return 'bg-purple-100 text-purple-800';
      case 'enterprise':
        return 'bg-gold-100 text-gold-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTierIcon = (tier: string) => {
    switch (tier) {
      case 'starter':
        return BoltIcon;
      case 'pro':
        return StarIcon;
      case 'enterprise':
        return CurrencyDollarIcon;
      default:
        return CreditCardIcon;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getUsagePercentage = () => {
    if (!balance) return 0;
    const used = balance.monthly_allocation - balance.credit_balance;
    return Math.min((used / balance.monthly_allocation) * 100, 100);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl p-6 h-32"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Credit Dashboard</h1>
            <p className="text-gray-600 mt-1">Manage your AI credits and subscription</p>
          </div>
          
          {balance && (
            <div className="flex items-center space-x-4">
              <div className={`px-4 py-2 rounded-full font-semibold ${getTierColor(balance.subscription_tier)}`}>
                {balance.subscription_tier.charAt(0).toUpperCase() + balance.subscription_tier.slice(1)} Plan
              </div>
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 mb-8 bg-white rounded-xl p-1 shadow-sm">
          {[
            { key: 'overview', label: 'Overview', icon: ChartBarIcon },
            { key: 'packages', label: 'Credit Packages', icon: CreditCardIcon },
            { key: 'history', label: 'Transaction History', icon: ClockIcon }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        {activeTab === 'overview' && balance && (
          <div className="space-y-8">
            {/* Credit Balance Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Current Balance */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Current Balance</h3>
                  <CurrencyDollarIcon className="w-8 h-8 opacity-80" />
                </div>
                <div className="text-3xl font-bold mb-2">{balance.credit_balance}</div>
                <p className="text-blue-100">Credits available</p>
              </motion.div>

              {/* Monthly Allocation */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-xl p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Monthly Allocation</h3>
                  <BoltIcon className="w-8 h-8 text-purple-600" />
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-2">{balance.monthly_allocation}</div>
                <p className="text-gray-600">Credits per month</p>
                
                {/* Usage Progress */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                    <span>Usage this month</span>
                    <span>{getUsagePercentage().toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-purple-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${getUsagePercentage()}%` }}
                    />
                  </div>
                </div>
              </motion.div>

              {/* Subscription Info */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-xl p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Subscription</h3>
                  {React.createElement(getTierIcon(balance.subscription_tier), {
                    className: "w-8 h-8 text-gold-600"
                  })}
                </div>
                <div className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold mb-2 ${getTierColor(balance.subscription_tier)}`}>
                  {balance.subscription_tier.charAt(0).toUpperCase() + balance.subscription_tier.slice(1)} Plan
                </div>
                <p className="text-gray-600 text-sm">
                  Renewed {formatDate(balance.last_credit_renewal)}
                </p>
              </motion.div>
            </div>

            {/* Usage Stats */}
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="bg-white rounded-xl p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-gray-900">Total Spent</h4>
                    <ArrowUpIcon className="w-5 h-5 text-red-500" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{stats.total_spent}</div>
                  <p className="text-gray-600 text-sm">All time credits</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="bg-white rounded-xl p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-gray-900">This Month</h4>
                    <ChartBarIcon className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">{stats.this_month_spent}</div>
                  <p className="text-gray-600 text-sm">Credits used</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="bg-white rounded-xl p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-gray-900">Most Used</h4>
                    <StarIcon className="w-5 h-5 text-yellow-500" />
                  </div>
                  <div className="text-lg font-bold text-gray-900 capitalize">
                    {stats.most_used_feature.replace('_', ' ')}
                  </div>
                  <p className="text-gray-600 text-sm">Feature</p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="bg-white rounded-xl p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-gray-900">Trend</h4>
                    {stats.usage_trend === 'up' ? (
                      <ArrowUpIcon className="w-5 h-5 text-red-500" />
                    ) : stats.usage_trend === 'down' ? (
                      <ArrowDownIcon className="w-5 h-5 text-green-500" />
                    ) : (
                      <div className="w-5 h-5 bg-gray-400 rounded-full" />
                    )}
                  </div>
                  <div className="text-lg font-bold text-gray-900 capitalize">
                    {stats.usage_trend}
                  </div>
                  <p className="text-gray-600 text-sm">Usage pattern</p>
                </motion.div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => setActiveTab('packages')}
                  className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                >
                  <CreditCardIcon className="w-6 h-6 text-blue-600" />
                  <div className="text-left">
                    <div className="font-semibold text-gray-900">Buy Credits</div>
                    <div className="text-sm text-gray-600">Purchase additional credits</div>
                  </div>
                </button>

                <button
                  onClick={() => setActiveTab('history')}
                  className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors"
                >
                  <ClockIcon className="w-6 h-6 text-purple-600" />
                  <div className="text-left">
                    <div className="font-semibold text-gray-900">View History</div>
                    <div className="text-sm text-gray-600">See transaction history</div>
                  </div>
                </button>

                <button className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors">
                  <StarIcon className="w-6 h-6 text-green-600" />
                  <div className="text-left">
                    <div className="font-semibold text-gray-900">Upgrade Plan</div>
                    <div className="text-sm text-gray-600">Get more monthly credits</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'packages' && (
          <CreditPackages onPurchaseSuccess={fetchCreditData} />
        )}

        {activeTab === 'history' && (
          <CreditHistory />
        )}
      </div>
    </div>
  );
}