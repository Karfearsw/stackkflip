import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';
import { CREDIT_COSTS } from '@/lib/credits';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

type UIAnalysisType = 'property_analyzer' | 'market_predictor' | 'deal_scorer' | 'contract_generator' | 'lead_qualifier';

function mapUiTypeToDbType(uiType: UIAnalysisType): string {
  switch (uiType) {
    case 'property_analyzer':
      // Default to basic for unified handler
      return 'property_analysis_basic';
    case 'market_predictor':
      return 'market_prediction';
    case 'deal_scorer':
      return 'deal_scorer';
    case 'contract_generator':
      return 'contract_generation';
    case 'lead_qualifier':
      return 'lead_qualification';
    default:
      return uiType;
  }
}

function getCreditCost(uiType: UIAnalysisType): number {
  switch (uiType) {
    case 'property_analyzer':
      return CREDIT_COSTS.PROPERTY_ANALYSIS_BASIC;
    case 'market_predictor':
      return CREDIT_COSTS.MARKET_PREDICTION_BASIC;
    case 'deal_scorer':
      return CREDIT_COSTS.DEAL_SCORER;
    case 'contract_generator':
      return CREDIT_COSTS.CONTRACT_GENERATION;
    case 'lead_qualifier':
      return CREDIT_COSTS.LEAD_QUALIFICATION;
    default:
      return 5;
  }
}

function buildPrompt(uiType: UIAnalysisType, data: any): string {
  if (uiType === 'property_analyzer') {
    const { address, purchase_price, expected_rent } = data || {};
    return `You are a seasoned real estate investment analyst. Analyze the property.
Return ONLY JSON with keys: investment_score (0-100), estimated_roi (percent), summary (string), key_findings (string[]), recommendations (string[]), warnings (string[]), confidence_score (0-100).
Inputs: {
  address: "${address || 'unknown'}",
  purchase_price: ${Number(purchase_price) || 0},
  expected_rent: ${Number(expected_rent) || 0}
}`;
  }

  if (uiType === 'market_predictor') {
    const { market_area, timeline, property_type } = data || {};
    return `You are a housing market strategist. Predict trends.
Return ONLY JSON with keys: price_trend (string), market_score (0-100), summary (string), key_findings (string[]), recommendations (string[]), warnings (string[]), confidence_score (0-100).
Inputs: {
  location: "${market_area || 'unknown'}",
  timeframe: "${timeline || '1_year'}",
  property_type: "${property_type || 'residential'}"
}`;
  }

  if (uiType === 'deal_scorer') {
    const { deal_details, investment_amount, expected_return } = data || {};
    return `You are an investment analyst. Score this deal.
Return ONLY JSON with keys: deal_score (0-100), risk_level (Low|Medium|High), summary (string), key_findings (string[]), recommendations (string[]), warnings (string[]), confidence_score (0-100).
Inputs: {
  description: "${(deal_details || '').toString().slice(0, 500)}",
  investment_amount: ${Number(investment_amount) || 0},
  expected_return_percent: ${Number(expected_return) || 0}
}`;
  }

  if (uiType === 'contract_generator') {
    const { contract_type, state, property_type } = data || {};
    return `You are a real estate legal assistant. Summarize generated contract.
Return ONLY JSON with keys: contract_type (string), pages (integer), summary (string), key_findings (string[]), recommendations (string[]), warnings (string[]), confidence_score (0-100).
Inputs: {
  contract_type: "${contract_type || 'purchase_agreement'}",
  state: "${state || 'unknown'}",
  property_type: "${property_type || 'single_family'}"
}`;
  }

  // lead_qualifier
  const { lead_info, budget_range, experience } = data || {};
  return `You are a sales analyst. Qualify the lead.
Return ONLY JSON with keys: lead_score (0-100), priority (Low|Medium|High), summary (string), key_findings (string[]), recommendations (string[]), warnings (string[]), confidence_score (0-100).
Inputs: {
  lead_info: "${(lead_info || '').toString().slice(0, 500)}",
  budget_range: "${budget_range || 'unknown'}",
  experience: "${experience || 'unknown'}"
}`;
}

function safeParseJson(text: string): any {
  try {
    return JSON.parse(text);
  } catch (_) {
    // Try to extract JSON block
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      const candidate = text.slice(start, end + 1);
      try {
        return JSON.parse(candidate);
      } catch (_) {
        return { summary: text.trim() };
      }
    }
    return { summary: text.trim() };
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, analysis_type, data } = req.body as {
      user_id: string;
      analysis_type: UIAnalysisType;
      data: any;
    };

    if (!user_id || !analysis_type) {
      return res.status(400).json({ error: 'User ID and analysis type are required' });
    }

    const creditCost = getCreditCost(analysis_type);
    const dbType = mapUiTypeToDbType(analysis_type);

    // Consume credits via RPC for reliability
    const { data: consumed, error: consumeError } = await supabase.rpc('consume_credits', {
      p_user_id: user_id,
      p_amount: creditCost,
      p_feature_used: dbType,
      p_reference_id: null,
      p_metadata: { analysis_type: analysis_type }
    });

    if (consumeError) {
      console.error('Error consuming credits:', consumeError);
      return res.status(500).json({ error: 'Failed to consume credits' });
    }

    if (!consumed) {
      return res.status(400).json({ error: 'Insufficient credits', code: 'INSUFFICIENT_CREDITS' });
    }

    // Build prompt and call OpenAI
    const prompt = buildPrompt(analysis_type, data);
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a professional real estate AI assistant. Respond with strict JSON only.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 900
    });

    const content = completion.choices?.[0]?.message?.content || '';
    const structured = safeParseJson(content);
    const confidenceScore = Math.max(50, Math.min(95, Number(structured?.confidence_score) || 80));

    // Save unified analysis record
    const { data: saved, error: saveError } = await supabase
      .from('ai_analyses')
      .insert({
        user_id,
        property_id: null,
        analysis_type: dbType,
        input_data: data || {},
        results: structured || {},
        credit_cost: creditCost,
        status: 'completed'
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving analysis:', saveError);
      return res.status(500).json({ error: 'Failed to save analysis' });
    }

    return res.status(200).json({
      id: saved.id,
      property_id: saved.property_id,
      analysis_type,
      result: structured,
      confidence_score: confidenceScore,
      credits_used: creditCost,
      created_at: saved.created_at,
      input_data: data || {}
    });

  } catch (error) {
    console.error('Unified analyze API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}