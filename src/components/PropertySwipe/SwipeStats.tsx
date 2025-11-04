import React from 'react';
import { motion } from 'framer-motion';
import { 
  XMarkIcon,
  HeartIcon,
  StarIcon,
  ChartBarIcon,
  TrophyIcon,
  FireIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon, StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';

interface SwipeStatsProps {
  stats: {
    total_swipes: number;
    likes: number;
    dislikes: number;
    super_likes: number;
    matches: number;
  };
  onClose: () => void;
}

export default function SwipeStats({ stats, onClose }: SwipeStatsProps) {
  const likeRate = stats.total_swipes > 0 ? ((stats.likes / stats.total_swipes) * 100).toFixed(1) : '0';
  const matchRate = stats.likes > 0 ? ((stats.matches / stats.likes) * 100).toFixed(1) : '0';
  const superLikeRate = stats.total_swipes > 0 ? ((stats.super_likes / stats.total_swipes) * 100).toFixed(1) : '0';

  const getActivityLevel = () => {
    if (stats.total_swipes >= 100) return { level: 'Expert Swiper', color: 'text-purple-600', icon: TrophyIcon };
    if (stats.total_swipes >= 50) return { level: 'Active Investor', color: 'text-blue-600', icon: FireIcon };
    if (stats.total_swipes >= 20) return { level: 'Getting Started', color: 'text-green-600', icon: ChartBarIcon };
    return { level: 'New User', color: 'text-gray-600', icon: HeartIcon };
  };

  const activity = getActivityLevel();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">Your Swipe Stats</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <XMarkIcon className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Activity Level */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full mb-4">
              <activity.icon className="w-8 h-8 text-white" />
            </div>
            <h3 className={`text-xl font-bold ${activity.color}`}>{activity.level}</h3>
            <p className="text-gray-600 text-sm mt-1">
              {stats.total_swipes} total swipes
            </p>
          </div>

          {/* Main Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-green-50 rounded-xl p-4 text-center">
              <HeartSolidIcon className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-green-600">{stats.likes}</div>
              <div className="text-sm text-gray-600">Likes</div>
            </div>

            <div className="bg-red-50 rounded-xl p-4 text-center">
              <XMarkIcon className="w-8 h-8 text-red-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-red-600">{stats.dislikes}</div>
              <div className="text-sm text-gray-600">Passes</div>
            </div>

            <div className="bg-blue-50 rounded-xl p-4 text-center">
              <StarSolidIcon className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-blue-600">{stats.super_likes}</div>
              <div className="text-sm text-gray-600">Super Likes</div>
            </div>

            <div className="bg-purple-50 rounded-xl p-4 text-center">
              <TrophyIcon className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-purple-600">{stats.matches}</div>
              <div className="text-sm text-gray-600">Matches</div>
            </div>
          </div>

          {/* Percentage Stats */}
          <div className="space-y-4">
            <h4 className="font-semibold text-gray-900">Your Preferences</h4>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Like Rate</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(parseFloat(likeRate), 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-green-600">{likeRate}%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Match Rate</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-purple-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(parseFloat(matchRate), 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-purple-600">{matchRate}%</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Super Like Rate</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(parseFloat(superLikeRate), 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-blue-600">{superLikeRate}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Insights */}
          <div className="bg-gray-50 rounded-xl p-4">
            <h4 className="font-semibold text-gray-900 mb-3">Insights</h4>
            <div className="space-y-2 text-sm text-gray-600">
              {stats.matches > 0 && (
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  <span>You have {stats.matches} potential deal{stats.matches !== 1 ? 's' : ''} to explore!</span>
                </div>
              )}
              
              {parseFloat(likeRate) > 70 && (
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  <span>You're quite selective - great for finding quality deals!</span>
                </div>
              )}
              
              {parseFloat(likeRate) < 30 && stats.total_swipes > 10 && (
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full" />
                  <span>Consider adjusting your preferences to see more matches.</span>
                </div>
              )}
              
              {stats.super_likes > 0 && (
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-purple-500 rounded-full" />
                  <span>Super likes show serious interest - use them wisely!</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={onClose}
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
            >
              Continue Swiping
            </button>
            
            {stats.matches > 0 && (
              <button
                onClick={() => {
                  onClose();
                  // TODO: Navigate to matches page
                }}
                className="w-full bg-purple-100 text-purple-700 py-3 px-6 rounded-xl font-semibold hover:bg-purple-200 transition-colors"
              >
                View Your Matches ({stats.matches})
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}