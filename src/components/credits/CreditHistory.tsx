import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ClockIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'react-hot-toast';

interface CreditTransaction {
  id: string;
  transaction_type: 'purchase' | 'consumption' | 'refund' | 'bonus';
  amount: number;
  feature_used?: string;
  description: string;
  created_at: string;
  balance_after: number;
}

export default function CreditHistory() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'purchase' | 'consumption' | 'refund' | 'bonus'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState<'all' | '7d' | '30d' | '90d'>('30d');

  useEffect(() => {
    if (user) {
      fetchTransactions();
    }
  }, [user, filter, dateRange]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        user_id: user?.id || '',
        ...(filter !== 'all' && { type: filter }),
        date_range: dateRange
      });

      const response = await fetch(`/api/credits/history?${params}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch transaction history');
      }

      const data = await response.json();
      setTransactions(data.transactions || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast.error('Failed to load transaction history');
    } finally {
      setLoading(false);
    }
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'purchase':
      case 'bonus':
        return ArrowUpIcon;
      case 'consumption':
        return ArrowDownIcon;
      case 'refund':
        return ArrowUpIcon;
      default:
        return ClockIcon;
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'purchase':
        return 'text-blue-600 bg-blue-100';
      case 'consumption':
        return 'text-red-600 bg-red-100';
      case 'refund':
        return 'text-green-600 bg-green-100';
      case 'bonus':
        return 'text-purple-600 bg-purple-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatAmount = (amount: number, type: string) => {
    const prefix = ['purchase', 'bonus', 'refund'].includes(type) ? '+' : '-';
    return `${prefix}${Math.abs(amount)}`;
  };

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = searchTerm === '' || 
      transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (transaction.feature_used && transaction.feature_used.toLowerCase().includes(searchTerm.toLowerCase()));
    
    return matchesSearch;
  });

  const filterOptions = [
    { key: 'all', label: 'All Transactions' },
    { key: 'purchase', label: 'Purchases' },
    { key: 'consumption', label: 'Usage' },
    { key: 'bonus', label: 'Bonuses' },
    { key: 'refund', label: 'Refunds' }
  ];

  const dateRangeOptions = [
    { key: 'all', label: 'All Time' },
    { key: '7d', label: 'Last 7 Days' },
    { key: '30d', label: 'Last 30 Days' },
    { key: '90d', label: 'Last 90 Days' }
  ];

  return (
    <div className="space-y-6">
      {/* Header and Filters */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Transaction History</h2>
            <p className="text-gray-600 text-sm">Track your credit purchases and usage</p>
          </div>

          <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
            {/* Search */}
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Type Filter */}
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {filterOptions.map(option => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>

            {/* Date Range Filter */}
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as any)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {dateRangeOptions.map(option => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6">
            <div className="space-y-4">
              {[...Array(5)].map((_, index) => (
                <div key={index} className="flex items-center space-x-4 animate-pulse">
                  <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                  <div className="h-4 bg-gray-200 rounded w-16"></div>
                </div>
              ))}
            </div>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <DocumentTextIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Transactions Found</h3>
            <p className="text-gray-600">
              {searchTerm || filter !== 'all' 
                ? 'No transactions match your current filters.'
                : 'You haven\'t made any credit transactions yet.'
              }
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredTransactions.map((transaction, index) => {
              const IconComponent = getTransactionIcon(transaction.transaction_type);
              const colorClasses = getTransactionColor(transaction.transaction_type);
              
              return (
                <motion.div
                  key={transaction.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="p-6 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-4">
                    {/* Icon */}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${colorClasses}`}>
                      <IconComponent className="w-5 h-5" />
                    </div>

                    {/* Transaction Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-gray-900 truncate">
                          {transaction.description}
                        </h4>
                        <div className="text-right">
                          <div className={`text-sm font-semibold ${
                            ['purchase', 'bonus', 'refund'].includes(transaction.transaction_type)
                              ? 'text-green-600'
                              : 'text-red-600'
                          }`}>
                            {formatAmount(transaction.amount, transaction.transaction_type)} credits
                          </div>
                          <div className="text-xs text-gray-500">
                            Balance: {transaction.balance_after}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between mt-1">
                        <div className="flex items-center space-x-2 text-xs text-gray-500">
                          <span className="capitalize">{transaction.transaction_type}</span>
                          {transaction.feature_used && (
                            <>
                              <span>•</span>
                              <span className="capitalize">{transaction.feature_used.replace('_', ' ')}</span>
                            </>
                          )}
                        </div>
                        <span className="text-xs text-gray-500">
                          {formatDate(transaction.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Summary Stats */}
      {!loading && filteredTransactions.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {filterOptions.slice(1).map(option => {
              const count = transactions.filter(t => t.transaction_type === option.key).length;
              const total = transactions
                .filter(t => t.transaction_type === option.key)
                .reduce((sum, t) => sum + Math.abs(t.amount), 0);
              
              return (
                <div key={option.key} className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">{count}</div>
                  <div className="text-sm text-gray-600">{option.label}</div>
                  <div className="text-xs text-gray-500 mt-1">{total} credits</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}