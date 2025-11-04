import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

type UIAnalysisType = 'property_analyzer' | 'market_predictor' | 'deal_scorer' | 'contract_generator' | 'lead_qualifier';

function mapDbTypeToUiType(dbType: string): UIAnalysisType {
  switch (dbType) {
    case 'property_analysis_basic':
    case 'property_analysis_comprehensive':
      return 'property_analyzer';
    case 'market_prediction':
      return 'market_predictor';
    case 'deal_scorer':
      return 'deal_scorer';
    case 'contract_generation':
      return 'contract_generator';
    case 'lead_qualification':
      return 'lead_qualifier';
    default:
      return 'property_analyzer';
  }
}

function uiFilterToDbTypes(filter?: UIAnalysisType): string[] | undefined {
  if (!filter) return undefined;
  switch (filter) {
    case 'property_analyzer':
      return ['property_analysis_basic', 'property_analysis_comprehensive'];
    case 'market_predictor':
      return ['market_prediction'];
    case 'deal_scorer':
      return ['deal_scorer'];
    case 'contract_generator':
      return ['contract_generation'];
    case 'lead_qualifier':
      return ['lead_qualification'];
    default:
      return undefined;
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, analysis_type } = req.query as { user_id?: string; analysis_type?: UIAnalysisType };

    if (!user_id) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    let query = supabase
      .from('ai_analyses')
      .select('id, user_id, property_id, analysis_type, input_data, results, credit_cost, created_at')
      .eq('user_id', user_id)
      .order('created_at', { ascending: false });

    const dbTypes = uiFilterToDbTypes(analysis_type);
    if (dbTypes && dbTypes.length > 0) {
      query = query.in('analysis_type', dbTypes);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching ai_analyses:', error);
      return res.status(500).json({ error: 'Failed to fetch analysis results' });
    }

    const results = (data || []).map((row: any) => {
      const uiType = mapDbTypeToUiType(row.analysis_type);
      const confidence = Math.max(50, Math.min(95, Number(row.results?.confidence_score) || 80));
      return {
        id: row.id,
        property_id: row.property_id || undefined,
        analysis_type: uiType,
        result: row.results || {},
        confidence_score: confidence,
        credits_used: Number(row.credit_cost) || 0,
        created_at: row.created_at,
        input_data: row.input_data || {}
      } as {
        id: string;
        property_id?: string;
        analysis_type: UIAnalysisType;
        result: any;
        confidence_score: number;
        credits_used: number;
        created_at: string;
        input_data: any;
      };
    });

    return res.status(200).json({ results });
  } catch (error) {
    console.error('Unified results API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}