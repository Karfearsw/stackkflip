'use client';

import React, { useState } from 'react';
import { FeatureStatusDashboard } from '@/components/features/FeatureStatusDashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Plus, 
  FileText, 
  Calendar, 
  Users, 
  AlertTriangle,
  CheckCircle,
  Clock,
  BarChart3,
  TrendingUp,
  Download
} from 'lucide-react';

export default function EnhancedFeatureReportsPage() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState(null);

  const handleCreateFeature = () => {
    setShowCreateModal(true);
  };

  const handleEditFeature = (feature: any) => {
    setSelectedFeature(feature);
    // Open edit modal
  };

  const handleDeleteFeature = async (featureId: string) => {
    if (confirm('Are you sure you want to delete this feature?')) {
      try {
        const response = await fetch(`/api/features/${featureId}`, {
          method: 'DELETE'
        });
        
        if (response.ok) {
          // Refresh the dashboard
          window.location.reload();
        } else {
          alert('Failed to delete feature');
        }
      } catch (error) {
        console.error('Error deleting feature:', error);
        alert('Failed to delete feature');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Feature Status Reports
              </h1>
              <p className="mt-2 text-gray-600">
                Comprehensive tracking and reporting of development features with real-time updates
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                Database-Backed
              </Badge>
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                Real-time
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats Bar */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center mb-1">
                <BarChart3 className="w-4 h-4 text-blue-500 mr-1" />
                <span className="text-sm font-medium text-gray-600">Total</span>
              </div>
              <div className="text-2xl font-bold text-gray-900">--</div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center mb-1">
                <CheckCircle className="w-4 h-4 text-green-500 mr-1" />
                <span className="text-sm font-medium text-gray-600">Completed</span>
              </div>
              <div className="text-2xl font-bold text-green-600">--</div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center mb-1">
                <Clock className="w-4 h-4 text-blue-500 mr-1" />
                <span className="text-sm font-medium text-gray-600">In Progress</span>
              </div>
              <div className="text-2xl font-bold text-blue-600">--</div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center mb-1">
                <AlertTriangle className="w-4 h-4 text-red-500 mr-1" />
                <span className="text-sm font-medium text-gray-600">Blocked</span>
              </div>
              <div className="text-2xl font-bold text-red-600">--</div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center mb-1">
                <Calendar className="w-4 h-4 text-orange-500 mr-1" />
                <span className="text-sm font-medium text-gray-600">Overdue</span>
              </div>
              <div className="text-2xl font-bold text-orange-600">--</div>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center mb-1">
                <TrendingUp className="w-4 h-4 text-purple-500 mr-1" />
                <span className="text-sm font-medium text-gray-600">Avg. Progress</span>
              </div>
              <div className="text-2xl font-bold text-purple-600">--%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <FeatureStatusDashboard
              showCreateButton={true}
              onCreateFeature={handleCreateFeature}
              onEditFeature={handleEditFeature}
              onDeleteFeature={handleDeleteFeature}
            />
          </TabsContent>

          <TabsContent value="reports" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-blue-500" />
                    Summary Report
                  </CardTitle>
                  <CardDescription>
                    High-level overview of all features with key metrics
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Generate Report
                  </Button>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-green-500" />
                    Detailed Report
                  </CardTitle>
                  <CardDescription>
                    Comprehensive report with all feature details and progress
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Generate Report
                  </Button>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-purple-500" />
                    Team Performance
                  </CardTitle>
                  <CardDescription>
                    Performance metrics by team members and assignments
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Generate Report
                  </Button>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-orange-500" />
                    Deadline Tracking
                  </CardTitle>
                  <CardDescription>
                    Features approaching deadlines and overdue items
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Generate Report
                  </Button>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                    Blockers Report
                  </CardTitle>
                  <CardDescription>
                    All active blockers and issues requiring attention
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Generate Report
                  </Button>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-500" />
                    Progress Trends
                  </CardTitle>
                  <CardDescription>
                    Historical progress and completion trends over time
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Generate Report
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Feature Completion Trends</CardTitle>
                  <CardDescription>
                    Track completion rates over time
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-64 flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Analytics charts will be implemented here</p>
                    <p className="text-sm">Integration with charting library needed</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Team Velocity</CardTitle>
                  <CardDescription>
                    Average completion time by team and complexity
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-64 flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Team velocity metrics will be shown here</p>
                    <p className="text-sm">Based on historical completion data</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Blocker Analysis</CardTitle>
                  <CardDescription>
                    Common blockers and resolution times
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-64 flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Blocker analysis will be displayed here</p>
                    <p className="text-sm">Identify patterns and improvement areas</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Effort Estimation Accuracy</CardTitle>
                  <CardDescription>
                    Compare estimated vs actual completion times
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-64 flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>Estimation accuracy metrics will be shown here</p>
                    <p className="text-sm">Help improve future planning</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Notification Settings</CardTitle>
                  <CardDescription>
                    Configure email notifications for status changes and deadlines
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center py-8 text-gray-500">
                    <p>Notification preferences will be configured here</p>
                    <p className="text-sm">Email alerts for status changes, deadlines, and blockers</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Report Automation</CardTitle>
                  <CardDescription>
                    Set up automated daily, weekly, or monthly reports
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center py-8 text-gray-500">
                    <p>Automated report scheduling will be configured here</p>
                    <p className="text-sm">Generate and email reports automatically</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Integration Settings</CardTitle>
                  <CardDescription>
                    Connect with external project management tools
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center py-8 text-gray-500">
                    <p>External integrations will be configured here</p>
                    <p className="text-sm">Sync with Jira, GitHub, Trello, etc.</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Data Management</CardTitle>
                  <CardDescription>
                    Import/export data and manage feature lifecycle
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center py-8 text-gray-500">
                    <p>Data management tools will be available here</p>
                    <p className="text-sm">Bulk operations and data migration</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Feature Creation Modal would go here */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Create New Feature</h2>
            <p className="text-gray-600 mb-4">Feature creation form would be implemented here</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button onClick={() => setShowCreateModal(false)}>
                Create Feature
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}