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

interface MarketPredictionRequest {
  user_id: string;
  location: string;
  prediction_type: 'basic' | 'detailed';
  timeframe: '6_months' | '1_year' | '3_years' | '5_years';
  property_type?: string;
  investment_budget?: number;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { 
      user_id, 
      location, 
      prediction_type, 
      timeframe, 
      property_type = 'residential',
      investment_budget 
    }: MarketPredictionRequest = req.body;

    if (!user_id || !location || !prediction_type || !timeframe) {
      return res.status(400).json({ 
        error: 'User ID, location, prediction type, and timeframe are required' 
      });
    }

    // Determine credit cost based on prediction type
    const creditCost = prediction_type === 'detailed' 
      ? CREDIT_COSTS.MARKET_PREDICTION_DETAILED 
      : CREDIT_COSTS.MARKET_PREDICTION_BASIC;

    // Consume credits first
    const consumeResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/credits/consume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id,
        feature_type: `market_prediction_${prediction_type}`,
        credit_cost: creditCost,
        metadata: { location, prediction_type, timeframe, property_type }
      })
    });

    if (!consumeResponse.ok) {
      const error = await consumeResponse.json();
      return res.status(consumeResponse.status).json(error);
    }

    // Create AI prompt based on prediction type
    const prompt = prediction_type === 'detailed' 
      ? createDetailedPredictionPrompt(location, timeframe, property_type, investment_budget)
      : createBasicPredictionPrompt(location, timeframe, property_type);

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are a senior real estate market analyst with expertise in market trends, economic indicators, and investment forecasting. Provide data-driven market predictions and insights."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.6,
      max_tokens: prediction_type === 'detailed' ? 2500 : 1200,
    });

    const predictionResult = completion.choices[0]?.message?.content;

    if (!predictionResult) {
      return res.status(500).json({ error: 'Failed to generate market prediction' });
    }

    // Parse the AI response into structured data
    const structuredPrediction = parsePredictionResult(predictionResult, prediction_type);

    // Save prediction to database
    const { data: savedPrediction, error: saveError } = await supabase
      .from('ai_analyses')
      .insert({
        user_id,
        analysis_type: `market_prediction_${prediction_type}`,
        input_data: { location, timeframe, property_type, investment_budget },
        result_data: structuredPrediction,
        credits_used: creditCost,
        status: 'completed'
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving prediction:', saveError);
      return res.status(500).json({ error: 'Failed to save prediction' });
    }

    return res.status(200).json({
      success: true,
      prediction_id: savedPrediction.id,
      prediction: structuredPrediction,
      credits_used: creditCost,
      prediction_type,
      timeframe
    });

  } catch (error) {
    console.error('Market prediction API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function createBasicPredictionPrompt(location: string, timeframe: string, propertyType: string): string {
  return `Provide a basic real estate market prediction for the following parameters:

Location: ${location}
Timeframe: ${timeframe.replace('_', ' ')}
Property Type: ${propertyType}

Please provide a JSON response with the following structure:
{
  "market_outlook": "bullish" | "bearish" | "neutral",
  "price_prediction": {
    "current_median_price": number,
    "predicted_price_change": number,
    "confidence_level": number (1-10)
  },
  "key_factors": [string],
  "market_trends": [string],
  "investment_recommendation": "buy" | "hold" | "sell" | "wait",
  "risk_level": "low" | "medium" | "high",
  "summary": string
}`;
}

function createDetailedPredictionPrompt(location: string, timeframe: string, propertyType: string, budget?: number): string {
  const budgetInfo = budget ? `Investment Budget: $${budget.toLocaleString()}` : '';
  
  return `Provide a comprehensive real estate market prediction and investment analysis:

Location: ${location}
Timeframe: ${timeframe.replace('_', ' ')}
Property Type: ${propertyType}
${budgetInfo}

Please provide a detailed JSON response with the following structure:
{
  "market_outlook": "bullish" | "bearish" | "neutral",
  "price_predictions": {
    "current_median_price": number,
    "6_month_prediction": number,
    "1_year_prediction": number,
    "3_year_prediction": number,
    "5_year_prediction": number,
    "confidence_levels": {
      "6_month": number (1-10),
      "1_year": number (1-10),
      "3_year": number (1-10),
      "5_year": number (1-10)
    }
  },
  "market_analysis": {
    "supply_demand_balance": "oversupply" | "balanced" | "undersupply",
    "inventory_levels": "high" | "normal" | "low",
    "days_on_market": number,
    "price_per_sqft_trend": "increasing" | "stable" | "decreasing"
  },
  "economic_factors": {
    "interest_rate_impact": string,
    "employment_trends": string,
    "population_growth": string,
    "infrastructure_development": [string]
  },
  "investment_opportunities": {
    "best_neighborhoods": [string],
    "property_types_to_target": [string],
    "investment_strategies": [string],
    "timing_recommendations": string
  },
  "risk_assessment": {
    "overall_risk_level": "low" | "medium" | "high",
    "key_risks": [string],
    "mitigation_strategies": [string]
  },
  "financial_projections": {
    "expected_roi": number,
    "cash_flow_potential": "positive" | "neutral" | "negative",
    "appreciation_potential": number,
    "rental_yield_forecast": number
  },
  "market_comparisons": {
    "vs_national_average": string,
    "vs_state_average": string,
    "similar_markets": [string]
  },
  "actionable_insights": [string],
  "investment_recommendation": "strong_buy" | "buy" | "hold" | "sell" | "avoid",
  "optimal_entry_timing": string,
  "summary": string
}`;
}

function parsePredictionResult(result: string, predictionType: string): any {
  try {
    // Try to extract JSON from the response
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    // Fallback: return raw text with basic structure
    return {
      raw_prediction: result,
      prediction_type: predictionType,
      generated_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error parsing prediction result:', error);
    return {
      raw_prediction: result,
      prediction_type: predictionType,
      generated_at: new Date().toISOString(),
      parse_error: true
    };
  }
}