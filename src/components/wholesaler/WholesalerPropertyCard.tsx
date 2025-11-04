import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  EyeIcon,
  HeartIcon,
  UsersIcon,
  PencilIcon,
  TrashIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  HomeIcon,
  MapPinIcon
} from '@heroicons/react/24/outline';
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
  status: string;
  created_at: string;
  views: number;
  likes: number;
  matches: number;
  description?: string;
}

interface WholesalerPropertyCardProps {
  property: Property;
  onUpdate: (property: Property) => void;
  onDelete: (propertyId: string) => void;
}

export default function WholesalerPropertyCard({ property, onUpdate, onDelete }: WholesalerPropertyCardProps) {
  const [loading, setLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'sold':
        return 'bg-blue-100 text-blue-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/wholesaler/properties`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          property_id: property.id,
          status: newStatus
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update property status');
      }

      const data = await response.json();
      onUpdate(data.property);
      toast.success('Property status updated successfully');
    } catch (error) {
      console.error('Error updating property:', error);
      toast.error('Failed to update property status');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/wholesaler/properties`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          property_id: property.id
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to delete property');
      }

      onDelete(property.id);
    } catch (error) {
      console.error('Error deleting property:', error);
      toast.error('Failed to delete property');
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  return (
    <motion.div
      className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden"
      whileHover={{ y: -2 }}
    >
      {/* Image */}
      <div className="relative h-48 bg-gray-200">
        {property.images && property.images.length > 0 ? (
          <img
            src={property.images[0]}
            alt={property.address}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <HomeIcon className="w-12 h-12 text-gray-400" />
          </div>
        )}
        
        {/* Status Badge */}
        <div className="absolute top-3 left-3">
          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(property.status)}`}>
            {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
          </span>
        </div>

        {/* Image Count */}
        {property.images && property.images.length > 1 && (
          <div className="absolute top-3 right-3 bg-black bg-opacity-50 text-white px-2 py-1 rounded-full text-xs">
            +{property.images.length - 1}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Price and Address */}
        <div className="mb-3">
          <h3 className="text-xl font-bold text-gray-900 mb-1">
            {formatPrice(property.price)}
          </h3>
          <div className="flex items-center text-gray-600 text-sm">
            <MapPinIcon className="w-4 h-4 mr-1" />
            <span className="truncate">{property.address}, {property.city}, {property.state}</span>
          </div>
        </div>

        {/* Property Details */}
        <div className="flex items-center space-x-4 text-sm text-gray-700 mb-4">
          <span>{property.bedrooms} bed</span>
          <span>{property.bathrooms} bath</span>
          <span>{property.square_feet?.toLocaleString()} sq ft</span>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center">
            <div className="flex items-center justify-center mb-1">
              <EyeIcon className="w-4 h-4 text-blue-600 mr-1" />
              <span className="text-lg font-semibold text-gray-900">{property.views}</span>
            </div>
            <span className="text-xs text-gray-600">Views</span>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center mb-1">
              <HeartIcon className="w-4 h-4 text-red-600 mr-1" />
              <span className="text-lg font-semibold text-gray-900">{property.likes}</span>
            </div>
            <span className="text-xs text-gray-600">Likes</span>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center mb-1">
              <UsersIcon className="w-4 h-4 text-green-600 mr-1" />
              <span className="text-lg font-semibold text-gray-900">{property.matches}</span>
            </div>
            <span className="text-xs text-gray-600">Matches</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <div className="flex items-center space-x-2">
            <select
              value={property.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={loading}
              className="text-sm border border-gray-300 rounded-lg px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="sold">Sold</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <button
              className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="View Analytics"
            >
              <ChartBarIcon className="w-4 h-4" />
            </button>
            
            <button
              className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
              title="Edit Property"
            >
              <PencilIcon className="w-4 h-4" />
            </button>
            
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Delete Property"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Property Info */}
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Listed {formatDate(property.created_at)}</span>
            <span className="capitalize">{property.property_type.replace('_', ' ')}</span>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Delete Property</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this property? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={loading}
                className="bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors flex items-center space-x-2"
              >
                {loading && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                )}
                <span>{loading ? 'Deleting...' : 'Delete'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </motion.div>
  );
}