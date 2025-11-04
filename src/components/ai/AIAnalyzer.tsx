import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChartBarIcon,
  ArrowTrendingUpIcon,
  StarIcon,
  DocumentTextIcon,
  UserGroupIcon,
  CpuChipIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'react-hot-toast';

interface AIAnalysisResult {
  id: string;
  property_id: string;
  analysis_type: 'property_analyzer' | 'market_predictor' | 'deal_scorer' | 'contract_generator' | 'lead_qualifier';
  result: any;
  confidence_score: number;
  credits_used: number;
  created_at: string;
}

interface AITool {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<any>;
  credits: { min: number; max: number };
  color: string;
  features: string[];
}

const AI_TOOLS: AITool[] = [
  {
    id: 'property_analyzer',
    name: 'AI Property Analyzer',
    description: 'Comprehensive property analysis with investment potential scoring',
    icon: ChartBarIcon,
    credits: { min: 10, max: 25 },
    color: 'blue',
    features: [
      'Property valuation analysis',
      'Rental income estimation',
      'Market comparison',
      'Investment risk assessment',
      'ROI calculations'
    ]
  },
  {
    id: 'market_predictor',
    name: 'AI Market Predictor',
    description: 'Predict market trends and property value appreciation',
    icon: ArrowTrendingUpIcon,
    credits: { min: 15, max: 30 },
    color: 'green',
    features: [
      'Market trend analysis',
      'Price appreciation forecast',
      'Neighborhood growth prediction',
      'Economic impact assessment',
      'Investment timing recommendations'
    ]
  },
  {
    id: 'deal_scorer',
    name: 'AI Deal Scorer',
    description: 'Score and rank investment deals based on multiple factors',
    icon: StarIcon,
    credits: { min: 5, max: 15 },
    color: 'yellow',
    features: [
      'Deal quality scoring',
      'Risk vs reward analysis',
      'Comparative deal ranking',
      'Investment strategy alignment',
      'Quick decision support'
    ]
  },
  {
    id: 'contract_generator',
    name: 'AI Contract Generator',
    description: 'Generate legal contracts and documents automatically',
    icon: DocumentTextIcon,
    credits: { min: 20, max: 50 },
    color: 'purple',
    features: [
      'Purchase agreement generation',
      'Lease agreement creation',
      'Legal clause optimization',
      'State-specific compliance',
      'Document customization'
    ]
  },
  {
    id: 'lead_qualifier',
    name: 'AI Lead Qualifier',
    description: 'Automatically qualify and score potential leads',
    icon: UserGroupIcon,
    credits: { min: 3, max: 8 },
    color: 'indigo',
    features: [
      'Lead scoring algorithm',
      'Buyer qualification',
      'Investment capacity analysis',
      'Communication preferences',
      'Follow-up recommendations'
    ]
  }
];

export default function AIAnalyzer() {
  const { user } = useAuth();
  const [selectedTool, setSelectedTool] = useState<AITool | null>(null);
  const [analysisData, setAnalysisData] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AIAnalysisResult[]>([]);

  const handleToolSelect = (tool: AITool) => {
    setSelectedTool(tool);
    setAnalysisData({});
  };

  const handleAnalysis = async () => {
    if (!selectedTool || !user) return;

    try {
      setLoading(true);
      
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: user.id,
          analysis_type: selectedTool.id,
          data: analysisData
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Analysis failed');
      }

      const result = await response.json();
      setResults(prev => [result, ...prev]);
      toast.success(`${selectedTool.name} completed successfully!`);
      setSelectedTool(null);
      setAnalysisData({});
    } catch (error: any) {
      console.error('Analysis error:', error);
      toast.error(error.message || 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const renderToolForm = () => {
    if (!selectedTool) return null;

    switch (selectedTool.id) {
      case 'property_analyzer':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Property Address
              </label>
              <input
                type="text"
                value={analysisData.address || ''}
                onChange={(e) => setAnalysisData(prev => ({ ...prev, address: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter property address"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Purchase Price ($)
                </label>
                <input
                  type="number"
                  value={analysisData.purchase_price || ''}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, purchase_price: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expected Rent ($)
                </label>
                <input
                  type="number"
                  value={analysisData.expected_rent || ''}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, expected_rent: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0"
                />
              </div>
            </div>
          </div>
        );

      case 'market_predictor':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Market Area
              </label>
              <input
                type="text"
                value={analysisData.market_area || ''}
                onChange={(e) => setAnalysisData(prev => ({ ...prev, market_area: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="City, State or ZIP code"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Prediction Timeline
              </label>
              <select
                value={analysisData.timeline || ''}
                onChange={(e) => setAnalysisData(prev => ({ ...prev, timeline: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="">Select timeline</option>
                <option value="6_months">6 Months</option>
                <option value="1_year">1 Year</option>
                <option value="3_years">3 Years</option>
                <option value="5_years">5 Years</option>
              </select>
            </div>
          </div>
        );

      case 'deal_scorer':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Deal Details
              </label>
              <textarea
                value={analysisData.deal_details || ''}
                onChange={(e) => setAnalysisData(prev => ({ ...prev, deal_details: e.target.value }))}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                placeholder="Describe the investment deal..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Investment Amount ($)
                </label>
                <input
                  type="number"
                  value={analysisData.investment_amount || ''}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, investment_amount: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expected Return (%)
                </label>
                <input
                  type="number"
                  value={analysisData.expected_return || ''}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, expected_return: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                  placeholder="0"
                />
              </div>
            </div>
          </div>
        );

      case 'contract_generator':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contract Type
              </label>
              <select
                value={analysisData.contract_type || ''}
                onChange={(e) => setAnalysisData(prev => ({ ...prev, contract_type: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="">Select contract type</option>
                <option value="purchase_agreement">Purchase Agreement</option>
                <option value="lease_agreement">Lease Agreement</option>
                <option value="option_contract">Option Contract</option>
                <option value="assignment_contract">Assignment Contract</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  State
                </label>
                <input
                  type="text"
                  value={analysisData.state || ''}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, state: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="State"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Property Type
                </label>
                <select
                  value={analysisData.property_type || ''}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, property_type: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="">Select type</option>
                  <option value="single_family">Single Family</option>
                  <option value="multi_family">Multi Family</option>
                  <option value="commercial">Commercial</option>
                  <option value="land">Land</option>
                </select>
              </div>
            </div>
          </div>
        );

      case 'lead_qualifier':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Lead Information
              </label>
              <textarea
                value={analysisData.lead_info || ''}
                onChange={(e) => setAnalysisData(prev => ({ ...prev, lead_info: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Paste lead information or description..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Budget Range ($)
                </label>
                <input
                  type="text"
                  value={analysisData.budget_range || ''}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, budget_range: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., 100k-200k"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Investment Experience
                </label>
                <select
                  value={analysisData.experience || ''}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, experience: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select experience</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="expert">Expert</option>
                </select>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'bg-blue-50 border-blue-200 text-blue-800',
      green: 'bg-green-50 border-green-200 text-green-800',
      yellow: 'bg-yellow-50 border-yellow-200 text-yellow-800',
      purple: 'bg-purple-50 border-purple-200 text-purple-800',
      indigo: 'bg-indigo-50 border-indigo-200 text-indigo-800'
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center space-x-3">
          <CpuChipIcon className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">AI-Powered Analysis Tools</h1>
            <p className="text-gray-600">Leverage artificial intelligence to make smarter investment decisions</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* AI Tools Selection */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Available AI Tools</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {AI_TOOLS.map((tool) => {
                const IconComponent = tool.icon;
                const isSelected = selectedTool?.id === tool.id;
                
                return (
                  <motion.div
                    key={tool.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      isSelected 
                        ? `${getColorClasses(tool.color)} border-opacity-100` 
                        : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => handleToolSelect(tool)}
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`p-2 rounded-lg ${
                        isSelected ? 'bg-white bg-opacity-50' : 'bg-white'
                      }`}>
                        <IconComponent className={`w-6 h-6 ${
                          isSelected ? `text-${tool.color}-600` : 'text-gray-600'
                        }`} />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h3 className={`font-semibold ${
                          isSelected ? 'text-gray-900' : 'text-gray-900'
                        }`}>
                          {tool.name}
                        </h3>
                        <p className={`text-sm mt-1 ${
                          isSelected ? 'text-gray-700' : 'text-gray-600'
                        }`}>
                          {tool.description}
                        </p>
                        
                        <div className="flex items-center justify-between mt-3">
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            isSelected 
                              ? 'bg-white bg-opacity-50 text-gray-700' 
                              : 'bg-gray-200 text-gray-600'
                          }`}>
                            {tool.credits.min}-{tool.credits.max} credits
                          </span>
                          
                          {isSelected && (
                            <CheckCircleIcon className="w-5 h-5 text-green-600" />
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Analysis Form */}
          {selectedTool && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm p-6 mt-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">
                  {selectedTool.name} Configuration
                </h3>
                <button
                  onClick={() => setSelectedTool(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>

              {renderToolForm()}

              <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-200">
                <div className="text-sm text-gray-600">
                  Cost: {selectedTool.credits.min}-{selectedTool.credits.max} credits
                </div>
                
                <button
                  onClick={handleAnalysis}
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                  {loading ? (
                    <>
                      <ClockIcon className="w-4 h-4 animate-spin" />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <CpuChipIcon className="w-4 h-4" />
                      <span>Run Analysis</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </div>

        {/* Recent Results */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Analysis</h3>
          
          {results.length === 0 ? (
            <div className="text-center py-8">
              <CpuChipIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 text-sm">No analyses yet</p>
              <p className="text-gray-500 text-xs mt-1">
                Select a tool to get started
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {results.slice(0, 5).map((result) => (
                <div
                  key={result.id}
                  className="p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-gray-900">
                      {AI_TOOLS.find(t => t.id === result.analysis_type)?.name}
                    </h4>
                    <span className="text-xs text-gray-500">
                      {result.credits_used} credits
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-gray-600">
                      Confidence: {result.confidence_score}%
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(result.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}