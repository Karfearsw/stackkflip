import React, { useState, useRef } from 'react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { 
  HeartIcon, 
  XMarkIcon, 
  StarIcon,
  MapPinIcon,
  HomeIcon,
  CurrencyDollarIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon, StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';

interface PropertyCardProps {
  property: {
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
  };
  onSwipe: (direction: 'left' | 'right' | 'up', propertyId: string) => void;
  isTop: boolean;
}

export default function PropertyCard({ property, onSwipe, isTop }: PropertyCardProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showDetails, setShowDetails] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-25, 25]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0]);

  const handleDragEnd = (event: any, info: PanInfo) => {
    const threshold = 100;
    const velocity = info.velocity.x;
    const offset = info.offset.x;
    const offsetY = info.offset.y;

    // Super like (up swipe)
    if (offsetY < -threshold && Math.abs(offset) < threshold) {
      onSwipe('up', property.id);
      return;
    }

    // Like (right swipe)
    if (offset > threshold || velocity > 500) {
      onSwipe('right', property.id);
      return;
    }

    // Dislike (left swipe)
    if (offset < -threshold || velocity < -500) {
      onSwipe('left', property.id);
      return;
    }

    // Reset position if not swiped far enough
    x.set(0);
    y.set(0);
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => 
      prev === property.images.length - 1 ? 0 : prev + 1
    );
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => 
      prev === 0 ? property.images.length - 1 : prev - 1
    );
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <motion.div
      ref={cardRef}
      className={`absolute inset-0 bg-white rounded-2xl shadow-2xl overflow-hidden cursor-grab active:cursor-grabbing ${
        isTop ? 'z-20' : 'z-10'
      }`}
      style={{
        x,
        y,
        rotate,
        opacity: isTop ? opacity : 1,
      }}
      drag={isTop}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      onDragEnd={handleDragEnd}
      whileTap={{ scale: 0.95 }}
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.9, opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Match Score Badge */}
      <div className="absolute top-4 right-4 z-30 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-3 py-1 rounded-full text-sm font-semibold shadow-lg">
        {property.match_score}% Match
      </div>

      {/* Image Section */}
      <div className="relative h-2/3 bg-gray-200">
        {property.images && property.images.length > 0 ? (
          <>
            <img
              src={property.images[currentImageIndex]}
              alt={property.address}
              className="w-full h-full object-cover"
            />
            
            {/* Image Navigation */}
            {property.images.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-all"
                >
                  ←
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-all"
                >
                  →
                </button>
                
                {/* Image Indicators */}
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                  {property.images.map((_, index) => (
                    <div
                      key={index}
                      className={`w-2 h-2 rounded-full ${
                        index === currentImageIndex ? 'bg-white' : 'bg-white bg-opacity-50'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-300">
            <HomeIcon className="w-16 h-16 text-gray-500" />
          </div>
        )}

        {/* Swipe Indicators */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          style={{ opacity: useTransform(x, [50, 150], [0, 1]) }}
        >
          <div className="bg-green-500 text-white px-6 py-3 rounded-full font-bold text-xl shadow-lg border-4 border-white">
            <HeartSolidIcon className="w-8 h-8" />
          </div>
        </motion.div>

        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          style={{ opacity: useTransform(x, [-150, -50], [1, 0]) }}
        >
          <div className="bg-red-500 text-white px-6 py-3 rounded-full font-bold text-xl shadow-lg border-4 border-white">
            <XMarkIcon className="w-8 h-8" />
          </div>
        </motion.div>

        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          style={{ opacity: useTransform(y, [-150, -50], [1, 0]) }}
        >
          <div className="bg-blue-500 text-white px-6 py-3 rounded-full font-bold text-xl shadow-lg border-4 border-white">
            <StarSolidIcon className="w-8 h-8" />
          </div>
        </motion.div>
      </div>

      {/* Property Details */}
      <div className="h-1/3 p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-2xl font-bold text-gray-900 truncate">
              {formatPrice(property.price)}
            </h3>
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              {showDetails ? 'Less' : 'More'}
            </button>
          </div>

          <div className="flex items-center text-gray-600 mb-2">
            <MapPinIcon className="w-4 h-4 mr-1" />
            <span className="text-sm truncate">{property.address}, {property.city}, {property.state}</span>
          </div>

          <div className="flex items-center space-x-4 text-sm text-gray-700 mb-3">
            <span>{property.bedrooms} bed</span>
            <span>{property.bathrooms} bath</span>
            <span>{property.square_feet?.toLocaleString()} sq ft</span>
            <span className="capitalize">{property.property_type}</span>
          </div>

          {showDetails ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center">
                  <CurrencyDollarIcon className="w-4 h-4 mr-1 text-green-600" />
                  <span>${property.price_per_sqft}/sq ft</span>
                </div>
                <div className="flex items-center">
                  <ChartBarIcon className="w-4 h-4 mr-1 text-blue-600" />
                  <span>${property.estimated_monthly_payment?.toLocaleString()}/mo</span>
                </div>
              </div>

              {property.investment_metrics && (
                <div className="grid grid-cols-3 gap-2 text-xs bg-gray-50 p-3 rounded-lg">
                  {property.investment_metrics.cap_rate && (
                    <div className="text-center">
                      <div className="font-semibold text-green-600">{property.investment_metrics.cap_rate}%</div>
                      <div className="text-gray-600">Cap Rate</div>
                    </div>
                  )}
                  {property.investment_metrics.cash_flow && (
                    <div className="text-center">
                      <div className="font-semibold text-blue-600">${property.investment_metrics.cash_flow}</div>
                      <div className="text-gray-600">Cash Flow</div>
                    </div>
                  )}
                  {property.investment_metrics.roi && (
                    <div className="text-center">
                      <div className="font-semibold text-purple-600">{property.investment_metrics.roi}%</div>
                      <div className="text-gray-600">ROI</div>
                    </div>
                  )}
                </div>
              )}

              {property.investment_highlights && property.investment_highlights.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {property.investment_highlights.map((highlight, index) => (
                    <span
                      key={index}
                      className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full"
                    >
                      {highlight}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1">
              {property.investment_highlights?.slice(0, 2).map((highlight, index) => (
                <span
                  key={index}
                  className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full"
                >
                  {highlight}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}