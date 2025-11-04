import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  PlusIcon,
  HomeIcon,
  EyeIcon,
  HeartIcon,
  ChartBarIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
  UsersIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'react-hot-toast';
import PropertyUploadModal from './PropertyUploadModal';
import WholesalerPropertyCard from './WholesalerPropertyCard';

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
  status: string;
  created_at: string;
  views: number;
  likes: number;
  matches: number;
  description?: string;
}

interface DashboardStats {
  total_properties: number;
  active_properties: number;
  total_views: number;
  total_likes: number;
  total_matches: number;
  pending_properties: number;
}

export default function WholesalerDashboard() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    total_properties: 0,
    active_properties: 0,
    total_views: 0,
    total_likes: 0,
    total_matches: 0,
    pending_properties: 0
  });
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'pending' | 'sold'>('all');

  useEffect(() => {
    if (user) {
      fetchProperties();
      fetchStats();
    }
  }, [user, filter]);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        user_id: user?.id || '',
        ...(filter !== 'all' && { status: filter })
      });

      const response = await fetch(`/api/wholesaler/properties?${params}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch properties');
      }

      const data = await response.json();
      setProperties(data.properties || []);
    } catch (error) {
      console.error('Error fetching properties:', error);
      toast.error('Failed to load properties');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`/api/wholesaler/stats?user_id=${user?.id}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch stats');
      }

      const data = await response.json();
      setStats(data.stats || stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handlePropertyUploaded = () => {
    setShowUploadModal(false);
    fetchProperties();
    fetchStats();
    toast.success('Property uploaded successfully!');
  };

  const handlePropertyUpdate = (updatedProperty: Property) => {
    setProperties(prev => 
      prev.map(p => p.id === updatedProperty.id ? updatedProperty : p)
    );
    fetchStats();
  };

  const handlePropertyDelete = (propertyId: string) => {
    setProperties(prev => prev.filter(p => p.id !== propertyId));
    fetchStats();
    toast.success('Property deleted successfully');
  };

  const statCards = [
    {
      title: 'Total Properties',
      value: stats.total_properties,
      icon: HomeIcon,
      color: 'bg-blue-500',
      change: '+12%'
    },
    {
      title: 'Active Listings',
      value: stats.active_properties,
      icon: ChartBarIcon,
      color: 'bg-green-500',
      change: '+8%'
    },
    {
      title: 'Total Views',
      value: stats.total_views,
      icon: EyeIcon,
      color: 'bg-purple-500',
      change: '+24%'
    },
    {
      title: 'Total Matches',
      value: stats.total_matches,
      icon: UsersIcon,
      color: 'bg-orange-500',
      change: '+15%'
    }
  ];

  const filterOptions = [
    { key: 'all', label: 'All Properties', count: stats.total_properties },
    { key: 'active', label: 'Active', count: stats.active_properties },
    { key: 'pending', label: 'Pending', count: stats.pending_properties },
    { key: 'sold', label: 'Sold', count: 0 }
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Wholesaler Dashboard</h1>
          <p className="text-gray-600 mt-1">Manage your property listings and track performance</p>
        </div>
        
        <motion.button
          onClick={() => setShowUploadModal(true)}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors flex items-center space-x-2 shadow-lg"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <PlusIcon className="w-5 h-5" />
          <span>Add Property</span>
        </motion.button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value.toLocaleString()}</p>
                <p className="text-sm text-green-600 mt-1">{stat.change} from last month</p>
              </div>
              <div className={`${stat.color} p-3 rounded-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <div className="flex items-center space-x-1 overflow-x-auto">
          {filterOptions.map((option) => (
            <button
              key={option.key}
              onClick={() => setFilter(option.key as any)}
              className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                filter === option.key
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {option.label} ({option.count})
            </button>
          ))}
        </div>
      </div>

      {/* Properties Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, index) => (
            <div key={index} className="bg-white rounded-xl shadow-sm p-6 animate-pulse">
              <div className="bg-gray-200 h-48 rounded-lg mb-4"></div>
              <div className="space-y-3">
                <div className="bg-gray-200 h-4 rounded w-3/4"></div>
                <div className="bg-gray-200 h-4 rounded w-1/2"></div>
                <div className="bg-gray-200 h-4 rounded w-2/3"></div>
              </div>
            </div>
          ))}
        </div>
      ) : properties.length === 0 ? (
        <div className="text-center py-12">
          <HomeIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Properties Found</h3>
          <p className="text-gray-600 mb-6">
            {filter === 'all' 
              ? "You haven't uploaded any properties yet. Start by adding your first property!"
              : `No ${filter} properties found. Try adjusting your filter.`
            }
          </p>
          <button
            onClick={() => setShowUploadModal(true)}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors"
          >
            Add Your First Property
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((property, index) => (
            <motion.div
              key={property.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <WholesalerPropertyCard
                property={property}
                onUpdate={handlePropertyUpdate}
                onDelete={handlePropertyDelete}
              />
            </motion.div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <PropertyUploadModal
          onClose={() => setShowUploadModal(false)}
          onSuccess={handlePropertyUploaded}
        />
      )}
    </div>
  );
}