"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { trpc } from '@/lib/trpc-client';
import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

interface LeadsChartProps {
  className?: string;
}

// Demo chart data for guest users
const generateGuestLeadsData = (days: number) => {
  const data = [];
  const now = new Date();
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    // Generate some realistic-looking data with trends
    const dayOfMonth = date.getDate();
    const multiplier = Math.sin(dayOfMonth / 10) + 1.5; // Creates a wave pattern
    
    data.push({
      date: date.toISOString(),
      new: Math.floor(3 * multiplier + Math.random() * 5),
      contacted: Math.floor(5 * multiplier + Math.random() * 3),
      qualified: Math.floor(2 * multiplier + Math.random() * 2),
      converted: Math.floor(1 * multiplier + Math.random() * 1),
      lost: Math.floor(1 * multiplier + Math.random() * 2),
    });
  }
  
  return data;
};

export function LeadsChart({ className }: LeadsChartProps) {
  const [days, setDays] = useState(30);
  const [isGuestUser, setIsGuestUser] = useState(false);
  const [guestData, setGuestData] = useState(() => generateGuestLeadsData(30));
  
  // Check if user is in guest mode
  useEffect(() => {
    const guestAccess = localStorage.getItem('guestAccess');
    setIsGuestUser(guestAccess === 'true');
  }, []);
  
  // Update guest data when days change
  useEffect(() => {
    if (isGuestUser) {
      setGuestData(generateGuestLeadsData(days));
    }
  }, [days, isGuestUser]);
  
  // Only query real data if not in guest mode
  const { data: chartData, isLoading, error } = trpc.analytics.getLeadsChart.useQuery(
    { days }, 
    { enabled: !isGuestUser }
  );
  
  // Use guest demo data if in guest mode
  const displayData = isGuestUser ? guestData : chartData;

  if (!isGuestUser && isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Leads Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!isGuestUser && error) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Leads Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 flex items-center justify-center text-red-500">
            Error loading chart data
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center">
          <CardTitle className="text-base font-medium">Leads Over Time</CardTitle>
          {isGuestUser && (
            <Badge variant="outline" className="ml-2 text-xs">
              Demo Data
            </Badge>
          )}
        </div>
        <Select value={days.toString()} onValueChange={(value) => setDays(parseInt(value))}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">7 days</SelectItem>
            <SelectItem value="30">30 days</SelectItem>
            <SelectItem value="90">90 days</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={displayData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 12 }}
                tickFormatter={(value) => new Date(value).toLocaleDateString()}
              />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip 
                labelFormatter={(value) => new Date(value).toLocaleDateString()}
                formatter={(value: number, name: string) => [value, name.charAt(0).toUpperCase() + name.slice(1)]}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="new" 
                stroke="#3b82f6" 
                strokeWidth={2}
                name="New"
              />
              <Line 
                type="monotone" 
                dataKey="contacted" 
                stroke="#10b981" 
                strokeWidth={2}
                name="Contacted"
              />
              <Line 
                type="monotone" 
                dataKey="qualified" 
                stroke="#f59e0b" 
                strokeWidth={2}
                name="Qualified"
              />
              <Line 
                type="monotone" 
                dataKey="converted" 
                stroke="#059669" 
                strokeWidth={2}
                name="Converted"
              />
              <Line 
                type="monotone" 
                dataKey="lost" 
                stroke="#dc2626" 
                strokeWidth={2}
                name="Lost"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export default LeadsChart;