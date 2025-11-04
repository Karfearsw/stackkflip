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

interface PropertyAnalysisRequest {
  user_id: string;
  property_id: string;
  analysis_type: 'basic' | 'comprehensive';
  property_data: {
    address: string;
    price: number;
    bedrooms: number;
    bathrooms: number;
    square_feet: number;
    lot_size?: number;
    year_built?: number;
    property_type: string;
    neighborhood?: string;
    description?: string;
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, property_id, analysis_type, property_data }: PropertyAnalysisRequest = req.body;

    if (!user_id || !property_id || !analysis_type || !property_data) {
      return res.status(400).json({ 
        error: 'User ID, property ID, analysis type, and property data are required' 
      });
    }

    // Determine credit cost based on analysis type
    const creditCost = analysis_type === 'comprehensive' 
      ? CREDIT_COSTS.PROPERTY_ANALYSIS_COMPREHENSIVE 
      : CREDIT_COSTS.PROPERTY_ANALYSIS_BASIC;

    // Consume credits first
    const consumeResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/credits/consume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id,
        feature_type: `property_analysis_${analysis_type}`,
        credit_cost: creditCost,
        metadata: { property_id, analysis_type }
      })
    });

    if (!consumeResponse.ok) {
      const error = await consumeResponse.json();
      return res.status(consumeResponse.status).json(error);
    }

    // Create AI prompt based on analysis type
    const prompt = analysis_type === 'comprehensive' 
      ? createComprehensiveAnalysisPrompt(property_data)
      : createBasicAnalysisPrompt(property_data);

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are a professional real estate investment analyst with 20+ years of experience. Provide detailed, actionable insights for real estate investors."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: analysis_type === 'comprehensive' ? 2000 : 1000,
    });

    const analysisResult = completion.choices[0]?.message?.content;

    if (!analysisResult) {
      return res.status(500).json({ error: 'Failed to generate analysis' });
    }

    // Parse the AI response into structured data
    const structuredAnalysis = parseAnalysisResult(analysisResult, analysis_type);

    // Save analysis to database
    const { data: savedAnalysis, error: saveError } = await supabase
      .from('ai_analyses')
      .insert({
        user_id,
        property_id,
        analysis_type: `property_analysis_${analysis_type}`,
        input_data: property_data,
        result_data: structuredAnalysis,
        credits_used: creditCost,
        status: 'completed'
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving analysis:', saveError);
      return res.status(500).json({ error: 'Failed to save analysis' });
    }

    return res.status(200).json({
      success: true,
      analysis_id: savedAnalysis.id,
      analysis: structuredAnalysis,
      credits_used: creditCost,
      analysis_type
    });

  } catch (error) {
    console.error('Property analysis API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function createBasicAnalysisPrompt(property: any): string {
  return `Analyze this real estate investment property and provide a basic investment analysis:

Property Details:
- Address: ${property.address}
- Price: $${property.price.toLocaleString()}
- Bedrooms: ${property.bedrooms}
- Bathrooms: ${property.bathrooms}
- Square Feet: ${property.square_feet}
- Year Built: ${property.year_built || 'Unknown'}
- Property Type: ${property.property_type}
- Neighborhood: ${property.neighborhood || 'Not specified'}

Please provide a JSON response with the following structure:
{
  "investment_score": number (1-10),
  "price_analysis": {
    "market_value_estimate": number,
    "price_per_sqft": number,
    "value_assessment": "undervalued" | "fairly_valued" | "overvalued"
  },
  "rental_potential": {
    "estimated_monthly_rent": number,
    "rental_yield": number,
    "cash_flow_estimate": number
  },
  "key_insights": [string],
  "risks": [string],
  "recommendation": "buy" | "pass" | "investigate_further"
}`;
}

function createComprehensiveAnalysisPrompt(property: any): string {
  return `Provide a comprehensive real estate investment analysis for this property:

Property Details:
- Address: ${property.address}
- Price: $${property.price.toLocaleString()}
- Bedrooms: ${property.bedrooms}
- Bathrooms: ${property.bathrooms}
- Square Feet: ${property.square_feet}
- Lot Size: ${property.lot_size || 'Unknown'}
- Year Built: ${property.year_built || 'Unknown'}
- Property Type: ${property.property_type}
- Neighborhood: ${property.neighborhood || 'Not specified'}
- Description: ${property.description || 'No description provided'}

Please provide a comprehensive JSON response with the following structure:
{
  "investment_score": number (1-10),
  "price_analysis": {
    "market_value_estimate": number,
    "price_per_sqft": number,
    "value_assessment": "undervalued" | "fairly_valued" | "overvalued",
    "comparable_properties": [{"address": string, "price": number, "price_per_sqft": number}]
  },
  "rental_analysis": {
    "estimated_monthly_rent": number,
    "rental_yield": number,
    "cash_flow_estimate": number,
    "cap_rate": number,
    "cash_on_cash_return": number
  },
  "market_analysis": {
    "neighborhood_score": number (1-10),
    "growth_potential": "high" | "medium" | "low",
    "market_trends": [string],
    "demographic_insights": [string]
  },
  "property_condition": {
    "estimated_repair_costs": number,
    "maintenance_concerns": [string],
    "upgrade_opportunities": [string]
  },
  "financial_projections": {
    "5_year_appreciation": number,
    "total_return_estimate": number,
    "break_even_timeline": string
  },
  "key_insights": [string],
  "risks": [string],
  "opportunities": [string],
  "recommendation": "strong_buy" | "buy" | "hold" | "pass" | "avoid",
  "action_items": [string]
}`;
}

function parseAnalysisResult(result: string, analysisType: string): any {
  try {
    // Try to extract JSON from the response
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    // Fallback: return raw text with basic structure
    return {
      raw_analysis: result,
      analysis_type: analysisType,
      generated_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error parsing analysis result:', error);
    return {
      raw_analysis: result,
      analysis_type: analysisType,
      generated_at: new Date().toISOString(),
      parse_error: true
    };
  }
}