"use client";

import { KPIWidget } from './KPIWidget';
import { trpc } from '@/lib/trpc-client';
import { Users, UserCheck, CheckSquare, DollarSign, TrendingUp, Clock, Info as InfoIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

interface KPIGridProps {
  className?: string;
}

// Demo data for guest users
const GUEST_DEMO_DATA = {
  totalLeads: 24,
  leadsChange: 8,
  activeBuyers: 12,
  buyersChange: 3,
  pendingTasks: 7,
  completedTasks: 15,
  tasksChange: 5,
  totalRevenue: 125000,
  revenueChange: 12,
  conversionRate: 18.5,
  conversionChange: 2.3
};

export function KPIGrid({ className }: KPIGridProps) {
  const [isGuestUser, setIsGuestUser] = useState(false);
  const [guestData, setGuestData] = useState(GUEST_DEMO_DATA);
  
  // Check if user is in guest mode
  useEffect(() => {
    const guestAccess = localStorage.getItem('guestAccess');
    setIsGuestUser(guestAccess === 'true');
  }, []);
  
  // Only query real data if not in guest mode
  const { data: kpis, isLoading, error } = trpc.analytics.getKPIs.useQuery(
    undefined, 
    { enabled: !isGuestUser }
  );

  // Use guest data or handle error for authenticated users
  if (error && !isGuestUser) {
    return (
      <div className={className}>
        <div className="text-red-500 text-center p-4">
          Error loading KPI data
        </div>
      </div>
    );
  }
  
  // Use guest demo data if in guest mode
  const displayData = isGuestUser ? guestData : kpis;

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 ${className}`}>
      <KPIWidget
        title="Total Leads"
        value={displayData?.totalLeads ?? 0}
        change={displayData?.leadsChange ? {
          value: displayData.leadsChange,
          type: displayData.leadsChange >= 0 ? 'increase' : 'decrease',
          period: 'last month'
        } : undefined}
        icon={Users}
        color="blue"
        isLoading={!isGuestUser && isLoading}
      />
      
      <KPIWidget
        title="Active Buyers"
        value={displayData?.activeBuyers ?? 0}
        change={displayData?.buyersChange ? {
          value: displayData.buyersChange,
          type: displayData.buyersChange >= 0 ? 'increase' : 'decrease',
          period: 'last month'
        } : undefined}
        icon={UserCheck}
        color="green"
        isLoading={!isGuestUser && isLoading}
      />
      
      <KPIWidget
        title="Pending Tasks"
        value={displayData?.pendingTasks ?? 0}
        icon={Clock}
        color="yellow"
        isLoading={!isGuestUser && isLoading}
      />
      
      <KPIWidget
        title="Completed Tasks"
        value={displayData?.completedTasks ?? 0}
        change={displayData?.tasksChange ? {
          value: displayData.tasksChange,
          type: displayData.tasksChange >= 0 ? 'increase' : 'decrease',
          period: 'last month'
        } : undefined}
        icon={CheckSquare}
        color="green"
        isLoading={!isGuestUser && isLoading}
      />
      
      <KPIWidget
        title="Total Revenue"
        value={displayData?.totalRevenue ? `$${displayData.totalRevenue.toLocaleString()}` : '$0'}
        change={displayData?.revenueChange ? {
          value: displayData.revenueChange,
          type: displayData.revenueChange >= 0 ? 'increase' : 'decrease',
          period: 'last month'
        } : undefined}
        icon={DollarSign}
        color="purple"
        isLoading={!isGuestUser && isLoading}
      />
      
      <KPIWidget
        title="Conversion Rate"
        value={displayData?.conversionRate ? `${displayData.conversionRate.toFixed(1)}%` : '0%'}
        change={displayData?.conversionChange ? {
          value: displayData.conversionChange,
          type: displayData.conversionChange >= 0 ? 'increase' : 'decrease',
          period: 'last month'
        } : undefined}
        icon={TrendingUp}
        color="blue"
        isLoading={!isGuestUser && isLoading}
      />
      
      {isGuestUser && (
        <div className="col-span-full mt-2">
          <div className="bg-blue-50 text-blue-800 px-4 py-2 rounded-md text-sm flex items-center">
            <InfoIcon className="h-4 w-4 mr-2" />
            <span>You're viewing demo data in guest mode. <a href="/signup" className="underline font-medium">Sign up</a> for real data.</span>
          </div>
        </div>
      )}
    </div>
  );
}