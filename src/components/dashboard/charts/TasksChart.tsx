"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { trpc } from '@/lib/trpc-client';
import { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

interface TasksChartProps {
  className?: string;
}

// Demo chart data for guest users
const generateGuestTasksData = (days: number) => {
  const data = [];
  const now = new Date();
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    // Generate some realistic-looking data with trends
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const multiplier = isWeekend ? 0.3 : 1; // Less activity on weekends
    
    data.push({
      date: date.toISOString(),
      pending: Math.floor((2 + Math.random() * 3) * multiplier),
      inProgress: Math.floor((4 + Math.random() * 2) * multiplier),
      completed: Math.floor((6 + Math.random() * 4) * multiplier),
    });
  }
  
  return data;
};

export function TasksChart({ className }: TasksChartProps) {
  const [days, setDays] = useState(30);
  const [isGuestUser, setIsGuestUser] = useState(false);
  const [guestData, setGuestData] = useState(() => generateGuestTasksData(30));
  
  // Check if user is in guest mode
  useEffect(() => {
    const guestAccess = localStorage.getItem('guestAccess');
    setIsGuestUser(guestAccess === 'true');
  }, []);
  
  // Update guest data when days change
  useEffect(() => {
    if (isGuestUser) {
      setGuestData(generateGuestTasksData(days));
    }
  }, [days, isGuestUser]);
  
  // Only query real data if not in guest mode
  const { data: chartData, isLoading, error } = trpc.analytics.getTasksChart.useQuery(
    { days }, 
    { enabled: !isGuestUser }
  );
  
  // Use guest demo data if in guest mode
  const displayData = isGuestUser ? guestData : chartData;

  if (!isGuestUser && isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Task Analytics</CardTitle>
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
          <CardTitle>Task Analytics</CardTitle>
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
          <CardTitle className="text-base font-medium">Task Analytics</CardTitle>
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
            <BarChart data={displayData}>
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
              <Bar dataKey="pending" fill="#f59e0b" name="Pending" />
              <Bar dataKey="inProgress" fill="#3b82f6" name="In Progress" />
              <Bar dataKey="completed" fill="#10b981" name="Completed" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export default TasksChart;