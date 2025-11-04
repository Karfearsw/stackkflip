import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  CreditCardIcon,
  StarIcon,
  BoltIcon,
  CheckIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'react-hot-toast';

interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  price: number;
  bonus_credits: number;
  description: string;
  is_popular: boolean;
  features: string[];
}

interface CreditPackagesProps {
  onPurchaseSuccess: () => void;
}

export default function CreditPackages({ onPurchaseSuccess }: CreditPackagesProps) {
  const { user } = useAuth();
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/credits/packages');
      
      if (!response.ok) {
        throw new Error('Failed to fetch credit packages');
      }

      const data = await response.json();
      setPackages(data.packages || []);
    } catch (error) {
      console.error('Error fetching packages:', error);
      toast.error('Failed to load credit packages');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (packageId: string) => {
    if (!user) {
      toast.error('Please sign in to purchase credits');
      return;
    }

    setPurchasing(packageId);
    
    try {
      // In a real implementation, this would integrate with Stripe or another payment processor
      const response = await fetch('/api/credits/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: user.id,
          package_id: packageId
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to process purchase');
      }

      const data = await response.json();
      toast.success(`Successfully purchased ${data.credits} credits!`);
      onPurchaseSuccess();
    } catch (error) {
      console.error('Error purchasing credits:', error);
      toast.error('Failed to purchase credits. Please try again.');
    } finally {
      setPurchasing(null);
    }
  };

  const getPackageIcon = (credits: number) => {
    if (credits >= 1000) return SparklesIcon;
    if (credits >= 500) return StarIcon;
    return BoltIcon;
  };

  const getPackageColor = (isPopular: boolean, credits: number) => {
    if (isPopular) return 'border-purple-500 bg-purple-50';
    if (credits >= 1000) return 'border-gold-500 bg-gold-50';
    return 'border-gray-200 bg-white';
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, index) => (
          <div key={index} className="bg-white rounded-xl p-6 shadow-sm animate-pulse">
            <div className="h-6 bg-gray-200 rounded mb-4"></div>
            <div className="h-8 bg-gray-200 rounded mb-2"></div>
            <div className="h-4 bg-gray-200 rounded mb-4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
            </div>
            <div className="h-10 bg-gray-200 rounded mt-6"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Credit Packages</h2>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Purchase additional credits to power your AI-driven real estate analysis. 
          All credits never expire and can be used across all premium features.
        </p>
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {packages.map((pkg, index) => {
          const IconComponent = getPackageIcon(pkg.credits);
          const totalCredits = pkg.credits + pkg.bonus_credits;
          
          return (
            <motion.div
              key={pkg.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`relative rounded-xl p-6 shadow-sm hover:shadow-md transition-all duration-300 border-2 ${getPackageColor(pkg.is_popular, pkg.credits)}`}
            >
              {/* Popular Badge */}
              {pkg.is_popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <div className="bg-purple-600 text-white px-4 py-1 rounded-full text-sm font-semibold">
                    Most Popular
                  </div>
                </div>
              )}

              {/* Package Header */}
              <div className="text-center mb-6">
                <div className={`inline-flex items-center justify-center w-12 h-12 rounded-full mb-4 ${
                  pkg.is_popular ? 'bg-purple-100' : 'bg-blue-100'
                }`}>
                  <IconComponent className={`w-6 h-6 ${
                    pkg.is_popular ? 'text-purple-600' : 'text-blue-600'
                  }`} />
                </div>
                
                <h3 className="text-xl font-bold text-gray-900 mb-2">{pkg.name}</h3>
                <p className="text-gray-600 text-sm">{pkg.description}</p>
              </div>

              {/* Credits and Price */}
              <div className="text-center mb-6">
                <div className="flex items-center justify-center space-x-2 mb-2">
                  <span className="text-3xl font-bold text-gray-900">{pkg.credits}</span>
                  {pkg.bonus_credits > 0 && (
                    <>
                      <span className="text-lg text-gray-500">+</span>
                      <span className="text-xl font-semibold text-green-600">{pkg.bonus_credits}</span>
                    </>
                  )}
                  <span className="text-gray-600">credits</span>
                </div>
                
                {pkg.bonus_credits > 0 && (
                  <p className="text-sm text-green-600 font-medium mb-2">
                    {pkg.bonus_credits} bonus credits included!
                  </p>
                )}
                
                <div className="text-2xl font-bold text-gray-900">
                  ${pkg.price}
                </div>
                <p className="text-sm text-gray-600">
                  ${(pkg.price / totalCredits).toFixed(3)} per credit
                </p>
              </div>

              {/* Features */}
              <div className="space-y-2 mb-6">
                {pkg.features.map((feature, featureIndex) => (
                  <div key={featureIndex} className="flex items-center space-x-2">
                    <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0" />
                    <span className="text-sm text-gray-700">{feature}</span>
                  </div>
                ))}
              </div>

              {/* Purchase Button */}
              <button
                onClick={() => handlePurchase(pkg.id)}
                disabled={purchasing === pkg.id}
                className={`w-full py-3 px-6 rounded-xl font-semibold transition-colors ${
                  pkg.is_popular
                    ? 'bg-purple-600 text-white hover:bg-purple-700'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                } disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2`}
              >
                {purchasing === pkg.id ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <CreditCardIcon className="w-5 h-5" />
                    <span>Purchase Credits</span>
                  </>
                )}
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Additional Info */}
      <div className="bg-blue-50 rounded-xl p-6">
        <div className="flex items-start space-x-4">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <SparklesIcon className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Credit Usage Guide</h3>
            <div className="space-y-2 text-sm text-gray-700">
              <div className="flex items-center justify-between">
                <span>• AI Property Analysis (Basic)</span>
                <span className="font-medium">10 credits</span>
              </div>
              <div className="flex items-center justify-between">
                <span>• AI Property Analysis (Comprehensive)</span>
                <span className="font-medium">25 credits</span>
              </div>
              <div className="flex items-center justify-between">
                <span>• AI Market Prediction</span>
                <span className="font-medium">15-30 credits</span>
              </div>
              <div className="flex items-center justify-between">
                <span>• AI Deal Scorer</span>
                <span className="font-medium">5-15 credits</span>
              </div>
              <div className="flex items-center justify-between">
                <span>• AI Contract Generator</span>
                <span className="font-medium">20-50 credits</span>
              </div>
              <div className="flex items-center justify-between">
                <span>• AI Lead Qualifier</span>
                <span className="font-medium">3-8 credits</span>
              </div>
            </div>
            <p className="text-sm text-gray-600 mt-3">
              Credits never expire and can be used across all AI features. 
              Unused monthly subscription credits roll over for up to 3 months.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}