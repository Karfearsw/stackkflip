'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  XCircle, 
  Users, 
  Calendar,
  TrendingUp,
  Download,
  Filter,
  Search,
  Plus,
  Eye,
  Edit,
  Trash2,
  Target,
  AlertCircle,
  BarChart3
} from 'lucide-react';
import { format } from 'date-fns';

interface Feature {
  id: string;
  name: string;
  description?: string;
  category: string;
  type: 'feature' | 'page' | 'api' | 'component';
  status: 'Not Started' | 'In Progress' | 'Testing' | 'Blocked' | 'Completed';
  completion_percent: number;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  complexity: 'Simple' | 'Moderate' | 'Complex';
  effort_size: 'Small' | 'Medium' | 'Large' | 'Extra Large';
  effort_estimate?: string;
  business_impact?: string;
  target_completion_date?: string;
  actual_completion_date?: string;
  created_at: string;
  updated_at: string;
  owner?: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
  };
  team_assignments?: Array<{
    id: string;
    role?: string;
    user: {
      id: string;
      username: string;
      firstName: string;
      lastName: string;
    };
  }>;
  blockers?: Array<{
    id: string;
    title: string;
    severity: string;
    status: string;
  }>;
  milestones?: Array<{
    id: string;
    title: string;
    status: string;
    target_date?: string;
    completion_percent: number;
  }>;
}

interface DashboardFilters {
  status: string;
  priority: string;
  complexity: string;
  effort_size: string;
  category: string;
  owner_id: string;
  search: string;
}

interface FeatureStatusDashboardProps {
  initialData?: Feature[];
  showCreateButton?: boolean;
  onCreateFeature?: () => void;
  onEditFeature?: (feature: Feature) => void;
  onDeleteFeature?: (featureId: string) => void;
}

export function FeatureStatusDashboard({ 
  initialData = [], 
  showCreateButton = true,
  onCreateFeature,
  onEditFeature,
  onDeleteFeature 
}: FeatureStatusDashboardProps) {
  const [features, setFeatures] = useState<Feature[]>(initialData);
  const [loading, setLoading] = useState(!initialData.length);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  
  const [filters, setFilters] = useState<DashboardFilters>({
    status: '',
    priority: '',
    complexity: '',
    effort_size: '',
    category: '',
    owner_id: '',
    search: ''
  });

  // Fetch features from API
  const fetchFeatures = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      
      Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });

      const response = await fetch(`/api/features?${queryParams}`);
      if (!response.ok) throw new Error('Failed to fetch features');
      
      const data = await response.json();
      setFeatures(data.features || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load features');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialData.length) {
      fetchFeatures();
    }
  }, [filters]);

  // Calculate dashboard metrics
  const metrics = useMemo(() => {
    const total = features.length;
    const completed = features.filter(f => f.status === 'Completed').length;
    const inProgress = features.filter(f => f.status === 'In Progress').length;
    const blocked = features.filter(f => f.status === 'Blocked').length;
    const notStarted = features.filter(f => f.status === 'Not Started').length;
    const testing = features.filter(f => f.status === 'Testing').length;
    
    const avgCompletion = total > 0 
      ? features.reduce((sum, f) => sum + f.completion_percent, 0) / total 
      : 0;

    const overdue = features.filter(f => 
      f.target_completion_date && 
      new Date(f.target_completion_date) < new Date() && 
      f.status !== 'Completed'
    ).length;

    const highPriority = features.filter(f => f.priority === 'High' || f.priority === 'Critical').length;
    const withBlockers = features.filter(f => f.blockers && f.blockers.length > 0).length;

    return {
      total,
      completed,
      inProgress,
      blocked,
      notStarted,
      testing,
      avgCompletion: Math.round(avgCompletion * 100) / 100,
      overdue,
      highPriority,
      withBlockers,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  }, [features]);

  // Status icon and color mapping
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Completed': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'In Progress': return <Clock className="w-4 h-4 text-blue-500" />;
      case 'Testing': return <Target className="w-4 h-4 text-purple-500" />;
      case 'Blocked': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'Not Started': return <AlertCircle className="w-4 h-4 text-gray-400" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'High': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getComplexityColor = (complexity: string) => {
    switch (complexity) {
      case 'Complex': return 'bg-red-50 text-red-700';
      case 'Moderate': return 'bg-yellow-50 text-yellow-700';
      case 'Simple': return 'bg-green-50 text-green-700';
      default: return 'bg-gray-50 text-gray-700';
    }
  };

  // Export functionality
  const handleExport = async (format: 'csv' | 'pdf') => {
    try {
      const queryParams = new URLSearchParams({
        format,
        report_type: 'detailed',
        ...filters
      });

      const response = await fetch(`/api/features/reports?${queryParams}`);
      
      if (format === 'csv') {
        const csvData = await response.text();
        const blob = new Blob([csvData], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `feature-report-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        const data = await response.json();
        // Handle PDF generation (could integrate with a PDF library or service)
        console.log('PDF export data:', data);
      }
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading feature status data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert className="m-4">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Feature Status Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Comprehensive tracking of development features and progress
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleExport('csv')}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport('pdf')}>
            <Download className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
          {showCreateButton && (
            <Button onClick={onCreateFeature}>
              <Plus className="w-4 h-4 mr-2" />
              Add Feature
            </Button>
          )}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Features</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.total}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.completionRate}% completion rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{metrics.inProgress}</div>
            <p className="text-xs text-muted-foreground">
              Avg. {metrics.avgCompletion}% complete
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Blocked</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{metrics.blocked}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.withBlockers} with active blockers
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{metrics.overdue}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.highPriority} high priority
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search features..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                className="pl-10"
              />
            </div>
            
            <Select value={filters.status} onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Statuses</SelectItem>
                <SelectItem value="Not Started">Not Started</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Testing">Testing</SelectItem>
                <SelectItem value="Blocked">Blocked</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.priority} onValueChange={(value) => setFilters(prev => ({ ...prev, priority: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Priorities</SelectItem>
                <SelectItem value="Critical">Critical</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.complexity} onValueChange={(value) => setFilters(prev => ({ ...prev, complexity: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Complexity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Complexities</SelectItem>
                <SelectItem value="Simple">Simple</SelectItem>
                <SelectItem value="Moderate">Moderate</SelectItem>
                <SelectItem value="Complex">Complex</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.effort_size} onValueChange={(value) => setFilters(prev => ({ ...prev, effort_size: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Effort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Efforts</SelectItem>
                <SelectItem value="Small">Small</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Large">Large</SelectItem>
                <SelectItem value="Extra Large">Extra Large</SelectItem>
              </SelectContent>
            </Select>

            <Button 
              variant="outline" 
              onClick={() => setFilters({
                status: '', priority: '', complexity: '', effort_size: '', 
                category: '', owner_id: '', search: ''
              })}
            >
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Status Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Status Distribution</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { status: 'Completed', count: metrics.completed, color: 'bg-green-500' },
                  { status: 'In Progress', count: metrics.inProgress, color: 'bg-blue-500' },
                  { status: 'Testing', count: metrics.testing, color: 'bg-purple-500' },
                  { status: 'Blocked', count: metrics.blocked, color: 'bg-red-500' },
                  { status: 'Not Started', count: metrics.notStarted, color: 'bg-gray-400' }
                ].map(({ status, count, color }) => (
                  <div key={status} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${color}`}></div>
                      <span className="text-sm font-medium">{status}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">{count}</span>
                      <div className="w-20 bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${color}`}
                          style={{ width: `${metrics.total > 0 ? (count / metrics.total) * 100 : 0}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Updates</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {features
                    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
                    .slice(0, 5)
                    .map((feature) => (
                      <div key={feature.id} className="flex items-center gap-3 p-2 rounded-lg bg-gray-50">
                        {getStatusIcon(feature.status)}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{feature.name}</p>
                          <p className="text-xs text-gray-500">
                            Updated {format(new Date(feature.updated_at), 'MMM d, HH:mm')}
                          </p>
                        </div>
                        <Progress value={feature.completion_percent} className="w-16" />
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="features" className="space-y-4">
          <div className="grid gap-4">
            {features.map((feature) => (
              <Card key={feature.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(feature.status)}
                        <h3 className="text-lg font-semibold">{feature.name}</h3>
                        <Badge className={getPriorityColor(feature.priority)}>
                          {feature.priority}
                        </Badge>
                        <Badge variant="outline" className={getComplexityColor(feature.complexity)}>
                          {feature.complexity}
                        </Badge>
                      </div>
                      
                      {feature.description && (
                        <p className="text-gray-600 text-sm">{feature.description}</p>
                      )}
                      
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {feature.team_assignments?.length || 0} members
                        </span>
                        {feature.target_completion_date && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            Due {format(new Date(feature.target_completion_date), 'MMM d, yyyy')}
                          </span>
                        )}
                        {feature.blockers && feature.blockers.length > 0 && (
                          <span className="flex items-center gap-1 text-red-600">
                            <AlertTriangle className="w-4 h-4" />
                            {feature.blockers.length} blockers
                          </span>
                        )}
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>Progress</span>
                          <span>{feature.completion_percent}%</span>
                        </div>
                        <Progress value={feature.completion_percent} className="h-2" />
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      <Button variant="ghost" size="sm">
                        <Eye className="w-4 h-4" />
                      </Button>
                      {onEditFeature && (
                        <Button variant="ghost" size="sm" onClick={() => onEditFeature(feature)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                      )}
                      {onDeleteFeature && (
                        <Button variant="ghost" size="sm" onClick={() => onDeleteFeature(feature.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Feature Timeline</CardTitle>
              <CardDescription>
                Upcoming deadlines and milestones
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {features
                  .filter(f => f.target_completion_date)
                  .sort((a, b) => new Date(a.target_completion_date!).getTime() - new Date(b.target_completion_date!).getTime())
                  .slice(0, 10)
                  .map((feature) => {
                    const isOverdue = new Date(feature.target_completion_date!) < new Date() && feature.status !== 'Completed';
                    return (
                      <div key={feature.id} className={`flex items-center gap-4 p-3 rounded-lg border ${isOverdue ? 'border-red-200 bg-red-50' : 'border-gray-200'}`}>
                        {getStatusIcon(feature.status)}
                        <div className="flex-1">
                          <p className="font-medium">{feature.name}</p>
                          <p className="text-sm text-gray-500">
                            {format(new Date(feature.target_completion_date!), 'MMM d, yyyy')}
                            {isOverdue && <span className="text-red-600 ml-2">(Overdue)</span>}
                          </p>
                        </div>
                        <Progress value={feature.completion_percent} className="w-20" />
                        <span className="text-sm font-medium">{feature.completion_percent}%</span>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Completion Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Analytics charts would be implemented here</p>
                  <p className="text-sm">Integration with charting library needed</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Team Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Team performance metrics would be shown here</p>
                  <p className="text-sm">Based on feature assignments and completion rates</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}