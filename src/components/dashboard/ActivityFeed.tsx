"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { trpc } from '@/lib/trpc-client';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';
import { Users, UserCheck, CheckSquare, DollarSign, Clock, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ActivityFeedProps {
  className?: string;
}

// Demo activity data for guest users
const GUEST_DEMO_ACTIVITIES = [
  {
    id: 'guest-activity-1',
    title: 'New lead added',
    description: 'John Smith was added as a new lead',
    type: 'lead',
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
  },
  {
    id: 'guest-activity-2',
    title: 'Task completed',
    description: 'Follow-up call with potential buyer completed',
    type: 'task',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
  },
  {
    id: 'guest-activity-3',
    title: 'New offer created',
    description: 'Offer for 123 Main St property was created',
    type: 'offer',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), // 5 hours ago
  },
  {
    id: 'guest-activity-4',
    title: 'Buyer added',
    description: 'Sarah Johnson was added as a new buyer',
    type: 'buyer',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 day ago
  },
];

const getActivityIcon = (type: string) => {
  switch (type) {
    case 'lead':
      return Users;
    case 'buyer':
      return UserCheck;
    case 'task':
      return CheckSquare;
    case 'offer':
      return DollarSign;
    default:
      return Plus;
  }
};

const getActivityColor = (type: string) => {
  switch (type) {
    case 'lead':
      return 'bg-gray-100 text-black';
    case 'buyer':
      return 'bg-gray-100 text-black';
    case 'task':
      return 'bg-gray-100 text-black';
    case 'offer':
      return 'bg-red-500 text-white';
    default:
      return 'bg-gray-100 text-black';
  }
};

export function ActivityFeed({ className }: ActivityFeedProps) {
  const [isGuestUser, setIsGuestUser] = useState(false);
  const [guestData, setGuestData] = useState(GUEST_DEMO_ACTIVITIES);
  
  // Check if user is in guest mode
  useEffect(() => {
    const guestAccess = localStorage.getItem('guestAccess');
    setIsGuestUser(guestAccess === 'true');
  }, []);
  
  // Only query real data if not in guest mode
  const { data: activities, isLoading, error } = trpc.analytics.getActivityFeed.useQuery(
    undefined, 
    { enabled: !isGuestUser }
  );
  
  // Use guest demo data if in guest mode
  const displayData = isGuestUser ? guestData : activities;

  if (!isGuestUser && isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-base font-medium text-black">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-3 bg-gray-100 rounded animate-pulse w-24"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!isGuestUser && (error || !activities)) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-base font-medium text-black">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-red-500 py-8">
            Error loading activity feed
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!isGuestUser && activities && activities.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-base font-medium text-black">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-black py-8">
            <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No recent activity</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-base font-medium text-black">
          Recent Activity
          {isGuestUser && (
            <Badge variant="outline" className="ml-2 text-xs">
              Demo Data
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {displayData && displayData.map((activity) => {
            const Icon = getActivityIcon(activity.type);
            return (
              <div key={activity.id} className="flex items-start space-x-3">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className={getActivityColor(activity.type)}>
                    <Icon className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <p className="text-sm font-medium text-black truncate">
                      {activity.title}
                    </p>
                    <Badge variant="secondary" className="text-xs">
                      {activity.type}
                    </Badge>
                  </div>
                  <p className="text-sm text-black mt-1">
                    {activity.description}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}