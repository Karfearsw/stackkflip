import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ChartBarIcon,
  ArrowTrendingUpIcon,
  StarIcon,
  DocumentTextIcon,
  UserGroupIcon,
  EyeIcon,
  ArrowDownIcon,
  ShareIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'react-hot-toast';

interface AIAnalysisResult {
  id: string;
  property_id?: string;
  analysis_type: 'property_analyzer' | 'market_predictor' | 'deal_scorer' | 'contract_generator' | 'lead_qualifier';
  result: any;
  confidence_score: number;
  credits_used: number;
  created_at: string;
  input_data: any;
}

interface ResultDisplayProps {
  result: AIAnalysisResult;
  onView: (result: AIAnalysisResult) => void;
}

const ANALYSIS_TYPES = {
  property_analyzer: {
    name: 'Property Analyzer',
    icon: ChartBarIcon,
    color: 'blue'
  },
  market_predictor: {
    name: 'Market Predictor',
    icon: ArrowTrendingUpIcon,
    color: 'green'
  },
  deal_scorer: {
    name: 'Deal Scorer',
    icon: StarIcon,
    color: 'yellow'
  },
  contract_generator: {
    name: 'Contract Generator',
    icon: DocumentTextIcon,
    color: 'purple'
  },
  lead_qualifier: {
    name: 'Lead Qualifier',
    icon: UserGroupIcon,
    color: 'indigo'
  }
};

function ResultCard({ result, onView }: ResultDisplayProps) {
  const analysisType = ANALYSIS_TYPES[result.analysis_type];
  const IconComponent = analysisType.icon;

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100';
    if (score >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-lg bg-${analysisType.color}-100`}>
            <IconComponent className={`w-6 h-6 text-${analysisType.color}-600`} />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {analysisType.name}
            </h3>
            <p className="text-sm text-gray-600">
              {formatDate(result.created_at)}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getConfidenceColor(result.confidence_score)}`}>
            {result.confidence_score}% confidence
          </span>
          <span className="text-xs text-gray-500">
            {result.credits_used} credits
          </span>
        </div>
      </div>

      {/* Result Preview */}
      <div className="mb-4">
        {result.analysis_type === 'property_analyzer' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-sm text-gray-600">Investment Score</div>
              <div className="text-xl font-bold text-gray-900">
                {result.result?.investment_score || 'N/A'}/100
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-sm text-gray-600">Estimated ROI</div>
              <div className="text-xl font-bold text-green-600">
                {result.result?.estimated_roi || 'N/A'}%
              </div>
            </div>
          </div>
        )}

        {result.analysis_type === 'market_predictor' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-sm text-gray-600">Price Trend</div>
              <div className="text-xl font-bold text-green-600">
                {result.result?.price_trend || 'N/A'}
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-sm text-gray-600">Market Score</div>
              <div className="text-xl font-bold text-gray-900">
                {result.result?.market_score || 'N/A'}/100
              </div>
            </div>
          </div>
        )}

        {result.analysis_type === 'deal_scorer' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-sm text-gray-600">Deal Score</div>
              <div className="text-xl font-bold text-yellow-600">
                {result.result?.deal_score || 'N/A'}/100
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-sm text-gray-600">Risk Level</div>
              <div className="text-xl font-bold text-gray-900">
                {result.result?.risk_level || 'N/A'}
              </div>
            </div>
          </div>
        )}

        {result.analysis_type === 'lead_qualifier' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-sm text-gray-600">Lead Score</div>
              <div className="text-xl font-bold text-indigo-600">
                {result.result?.lead_score || 'N/A'}/100
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="text-sm text-gray-600">Priority</div>
              <div className="text-xl font-bold text-gray-900">
                {result.result?.priority || 'N/A'}
              </div>
            </div>
          </div>
        )}

        {result.analysis_type === 'contract_generator' && (
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-sm text-gray-600">Contract Type</div>
            <div className="text-lg font-semibold text-gray-900">
              {result.result?.contract_type?.replace('_', ' ').toUpperCase() || 'N/A'}
            </div>
            <div className="text-sm text-gray-600 mt-1">
              {result.result?.pages || 0} pages generated
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
        <div className="flex items-center space-x-2">
          {result.result?.warnings && result.result.warnings.length > 0 && (
            <div className="flex items-center space-x-1 text-yellow-600">
              <ExclamationTriangleIcon className="w-4 h-4" />
              <span className="text-xs">{result.result.warnings.length} warnings</span>
            </div>
          )}
          {result.result?.recommendations && result.result.recommendations.length > 0 && (
            <div className="flex items-center space-x-1 text-blue-600">
              <InformationCircleIcon className="w-4 h-4" />
              <span className="text-xs">{result.result.recommendations.length} recommendations</span>
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => onView(result)}
            className="flex items-center space-x-1 px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          >
            <EyeIcon className="w-4 h-4" />
            <span>View Details</span>
          </button>
          
          <button className="flex items-center space-x-1 px-3 py-1 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
            <ArrowDownIcon className="w-4 h-4" />
            <span>Export</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function AIResults() {
  const { user } = useAuth();
  const [results, setResults] = useState<AIAnalysisResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedResult, setSelectedResult] = useState<AIAnalysisResult | null>(null);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    if (user) {
      fetchResults();
    }
  }, [user, filter]);

  const fetchResults = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        user_id: user?.id || '',
        ...(filter !== 'all' && { analysis_type: filter })
      });

      const response = await fetch(`/api/ai/results?${params}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch results');
      }

      const data = await response.json();
      setResults(data.results || []);
    } catch (error) {
      console.error('Error fetching results:', error);
      toast.error('Failed to load analysis results');
    } finally {
      setLoading(false);
    }
  };

  const handleViewResult = (result: AIAnalysisResult) => {
    setSelectedResult(result);
  };

  const renderDetailedResult = (result: AIAnalysisResult) => {
    const analysisType = ANALYSIS_TYPES[result.analysis_type];
    
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <analysisType.icon className={`w-8 h-8 text-${analysisType.color}-600`} />
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{analysisType.name}</h2>
              <p className="text-gray-600">
                Analysis completed on {new Date(result.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>
          <button
            onClick={() => setSelectedResult(null)}
            className="text-gray-400 hover:text-gray-600"
          >
            ×
          </button>
        </div>

        {/* Confidence and Credits */}
        <div className="flex items-center space-x-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-sm text-gray-600">Confidence Score</div>
            <div className="text-xl font-bold text-gray-900">{result.confidence_score}%</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-sm text-gray-600">Credits Used</div>
            <div className="text-xl font-bold text-gray-900">{result.credits_used}</div>
          </div>
        </div>

        {/* Detailed Results */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Analysis Results</h3>
          
          {/* Render specific result content based on analysis type */}
          <div className="space-y-4">
            {result.result?.summary && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Summary</h4>
                <p className="text-gray-700">{result.result.summary}</p>
              </div>
            )}

            {result.result?.key_findings && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Key Findings</h4>
                <ul className="space-y-1">
                  {result.result.key_findings.map((finding: string, index: number) => (
                    <li key={index} className="flex items-start space-x-2">
                      <CheckCircleIcon className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-700">{finding}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.result?.recommendations && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Recommendations</h4>
                <ul className="space-y-1">
                  {result.result.recommendations.map((rec: string, index: number) => (
                    <li key={index} className="flex items-start space-x-2">
                      <InformationCircleIcon className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-700">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.result?.warnings && result.result.warnings.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Warnings</h4>
                <ul className="space-y-1">
                  {result.result.warnings.map((warning: string, index: number) => (
                    <li key={index} className="flex items-start space-x-2">
                      <ExclamationTriangleIcon className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-700">{warning}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Raw data display */}
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Detailed Data</h4>
              <div className="bg-gray-50 rounded-lg p-4 overflow-x-auto">
                <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                  {JSON.stringify(result.result, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>

        {/* Input Data */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Input Parameters</h3>
          <div className="bg-gray-50 rounded-lg p-4">
            <pre className="text-sm text-gray-700 whitespace-pre-wrap">
              {JSON.stringify(result.input_data, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    );
  };

  if (selectedResult) {
    return (
      <div className="max-w-4xl mx-auto">
        {renderDetailedResult(selectedResult)}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">AI Analysis Results</h1>
            <p className="text-gray-600">View and manage your AI-powered analysis results</p>
          </div>

          <div className="flex items-center space-x-3">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Analyses</option>
              {Object.entries(ANALYSIS_TYPES).map(([key, type]) => (
                <option key={key} value={key}>{type.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, index) => (
            <div key={index} className="bg-white rounded-xl shadow-sm p-6 animate-pulse">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                  <div className="h-3 bg-gray-200 rounded w-24"></div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-gray-100 rounded-lg p-3">
                  <div className="h-3 bg-gray-200 rounded w-16 mb-2"></div>
                  <div className="h-6 bg-gray-200 rounded w-12"></div>
                </div>
                <div className="bg-gray-100 rounded-lg p-3">
                  <div className="h-3 bg-gray-200 rounded w-16 mb-2"></div>
                  <div className="h-6 bg-gray-200 rounded w-12"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <ChartBarIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Analysis Results</h3>
          <p className="text-gray-600 mb-6">
            You haven't run any AI analyses yet. Start by using one of our AI tools.
          </p>
          <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Run Your First Analysis
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {results.map((result) => (
            <ResultCard
              key={result.id}
              result={result}
              onView={handleViewResult}
            />
          ))}
        </div>
      )}
    </div>
  );
}