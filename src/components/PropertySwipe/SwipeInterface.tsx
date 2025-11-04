import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  HeartIcon, 
  XMarkIcon, 
  StarIcon,
  ArrowPathIcon,
  Cog6ToothIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon, StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';
import PropertyCard from './PropertyCard';
import SwipeStats from './SwipeStats';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'react-hot-toast';

interface Property {
  id: string;
  address: string;
  city: string;
  state: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  square_feet: number;
  property_type: string;
  images: string[];
  investment_highlights: string[];
  match_score: number;
  price_per_sqft: number;
  estimated_monthly_payment: number;
  investment_metrics?: {
    cap_rate?: number;
    cash_flow?: number;
    roi?: number;
  };
}

interface SwipeStats {
  total_swipes: number;
  likes: number;
  dislikes: number;
  super_likes: number;
  matches: number;
}

export default function SwipeInterface() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SwipeStats>({
    total_swipes: 0,
    likes: 0,
    dislikes: 0,
    super_likes: 0,
    matches: 0
  });
  const [showStats, setShowStats] = useState(false);
  const isPremium = (user?.subscriptionTier === 'premium') || (user?.role === 'ADMIN');

  useEffect(() => {
    if (user) {
      fetchProperties();
    }
  }, [user]);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/swipe/properties?user_id=${user?.id}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch properties');
      }

      const data = await response.json();
      setProperties(data.properties || []);
      setStats(data.stats || stats);
    } catch (error) {
      console.error('Error fetching properties:', error);
      toast.error('Failed to load properties');
    } finally {
      setLoading(false);
    }
  };

  const handleSwipe = async (direction: 'left' | 'right' | 'up', propertyId: string) => {
    if (!user) return;

    if (direction === 'up' && !isPremium) {
      toast.error('Super Like is a premium feature. Upgrade to use it.');
      return;
    }

    const actionMap = {
      left: 'dislike',
      right: 'like',
      up: 'super_like'
    };

    try {
      const response = await fetch('/api/swipe/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: user.id,
          property_id: propertyId,
          action: actionMap[direction]
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to record swipe');
      }

      const data = await response.json();
      
      // Update stats
      setStats(data.stats);

      // Show match notification if there's a match
      if (data.is_match) {
        toast.success('🎉 It\'s a match! Check your matches to connect.');
      }

      // Move to next property
      setCurrentIndex(prev => prev + 1);

      // Load more properties if running low
      if (currentIndex >= properties.length - 2) {
        fetchProperties();
      }

    } catch (error) {
      console.error('Error recording swipe:', error);
      toast.error('Failed to record swipe');
    }
  };

  const handleButtonSwipe = (direction: 'left' | 'right' | 'up') => {
    const currentProperty = properties[currentIndex];
    if (currentProperty) {
      handleSwipe(direction, currentProperty.id);
    }
  };

  const handleUndo = async () => {
    // TODO: Implement undo functionality
    toast.error('Undo feature coming soon!');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center">
          <ArrowPathIcon className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading properties...</p>
        </div>
      </div>
    );
  }

  if (properties.length === 0 || currentIndex >= properties.length) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <HeartSolidIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">No More Properties</h2>
            <p className="text-gray-600 mb-6">
              You've seen all available properties! Check back later for new listings or adjust your preferences.
            </p>
            <div className="space-y-3">
              <button
                onClick={fetchProperties}
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
              >
                Refresh Properties
              </button>
              <button
                onClick={() => setShowStats(true)}
                className="w-full bg-gray-100 text-gray-700 py-3 px-6 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
              >
                View Your Stats
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-bold text-gray-900">Property Swipe</h1>
          <div className="bg-white px-3 py-1 rounded-full shadow-sm">
            <span className="text-sm text-gray-600">
              {currentIndex + 1} of {properties.length}
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowStats(true)}
            className="p-2 bg-white rounded-full shadow-sm hover:shadow-md transition-shadow"
          >
            <ChartBarIcon className="w-5 h-5 text-gray-600" />
          </button>
          <button className="p-2 bg-white rounded-full shadow-sm hover:shadow-md transition-shadow">
            <Cog6ToothIcon className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Swipe Area */}
      <div className="relative max-w-md mx-auto h-[600px] mb-8">
        <AnimatePresence>
          {properties.slice(currentIndex, currentIndex + 2).map((property, index) => (
            <PropertyCard
              key={property.id}
              property={property}
              onSwipe={handleSwipe}
              isTop={index === 0}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-center space-x-6 max-w-md mx-auto">
        <motion.button
          onClick={() => handleButtonSwipe('left')}
          className="w-14 h-14 bg-white rounded-full shadow-lg flex items-center justify-center hover:shadow-xl transition-shadow"
          whileTap={{ scale: 0.9 }}
        >
          <XMarkIcon className="w-7 h-7 text-red-500" />
        </motion.button>

        <motion.button
          onClick={handleUndo}
          className="w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:shadow-xl transition-shadow"
          whileTap={{ scale: 0.9 }}
        >
          <ArrowPathIcon className="w-5 h-5 text-gray-500" />
        </motion.button>

        <motion.button
          onClick={() => handleButtonSwipe('right')}
          className="w-14 h-14 bg-white rounded-full shadow-lg flex items-center justify-center hover:shadow-xl transition-shadow"
          whileTap={{ scale: 0.9 }}
        >
          <HeartIcon className="w-7 h-7 text-green-500" />
        </motion.button>

        <motion.button
          onClick={() => handleButtonSwipe('up')}
          disabled={!isPremium}
          className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center transition-shadow ${
            isPremium
              ? 'bg-gradient-to-r from-blue-500 to-purple-600 hover:shadow-xl'
              : 'bg-gray-200 cursor-not-allowed'
          }`}
          whileTap={{ scale: 0.9 }}
        >
          <StarIcon className={`w-5 h-5 ${isPremium ? 'text-white' : 'text-gray-400'}`} />
        </motion.button>
      </div>

      {/* Quick Stats */}
      <div className="max-w-md mx-auto mt-6">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="grid grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-lg font-bold text-gray-900">{stats.total_swipes}</div>
              <div className="text-xs text-gray-600">Total</div>
            </div>
            <div>
              <div className="text-lg font-bold text-green-600">{stats.likes}</div>
              <div className="text-xs text-gray-600">Likes</div>
            </div>
            <div>
              <div className="text-lg font-bold text-blue-600">{stats.super_likes}</div>
              <div className="text-xs text-gray-600">Super</div>
            </div>
            <div>
              <div className="text-lg font-bold text-purple-600">{stats.matches}</div>
              <div className="text-xs text-gray-600">Matches</div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Modal */}
      {showStats && (
        <SwipeStats
          stats={stats}
          onClose={() => setShowStats(false)}
        />
      )}
    </div>
  );
}