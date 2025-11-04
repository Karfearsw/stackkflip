import React, { useState } from 'react';
import { GetServerSideProps } from 'next';
import { createServerSupabaseClient } from '@supabase/auth-helpers-nextjs';
import { MainLayout } from '@/components/layout/MainLayout';
import AIAnalyzer from '@/components/ai/AIAnalyzer';
import AIResults from '@/components/ai/AIResults';
import {
  CpuChipIcon,
  ChartBarIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';

interface AIPageProps {
  user: any;
}

export default function AIPage({ user }: AIPageProps) {
  const [activeTab, setActiveTab] = useState<'analyzer' | 'results' | 'settings'>('analyzer');

  const tabs = [
    {
      id: 'analyzer' as const,
      name: 'AI Tools',
      icon: CpuChipIcon,
      description: 'Run AI-powered analysis'
    },
    {
      id: 'results' as const,
      name: 'Results',
      icon: ChartBarIcon,
      description: 'View analysis results'
    },
    {
      id: 'settings' as const,
      name: 'Settings',
      icon: Cog6ToothIcon,
      description: 'Configure AI preferences'
    }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'analyzer':
        return <AIAnalyzer />;
      case 'results':
        return <AIResults />;
      case 'settings':
        return (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">AI Settings</h2>
              <p className="text-gray-600">AI settings and preferences will be available soon.</p>
            </div>
          </div>
        );
      default:
        return <AIAnalyzer />;
    }
  };

  return (
    <MainLayout user={user}>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <CpuChipIcon className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-3xl font-bold text-gray-900">AI-Powered Tools</h1>
                <p className="text-gray-600">Leverage artificial intelligence for smarter real estate decisions</p>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-8">
                {tabs.map((tab) => {
                  const IconComponent = tab.icon;
                  const isActive = activeTab === tab.id;
                  
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${
                        isActive
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <IconComponent
                        className={`-ml-0.5 mr-2 h-5 w-5 ${
                          isActive ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'
                        }`}
                      />
                      <div className="text-left">
                        <div>{tab.name}</div>
                        <div className="text-xs text-gray-500">{tab.description}</div>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Tab Content */}
          <div className="mt-8">
            {renderTabContent()}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const supabase = createServerSupabaseClient(ctx);
  
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return {
      redirect: {
        destination: '/login',
        permanent: false,
      },
    };
  }

  return {
    props: {
      user: session.user,
    },
  };
};