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

interface DealScorerRequest {
  user_id: string;
  property_id?: string;
  deal_data: {
    purchase_price: number;
    estimated_arv: number;
    repair_costs: number;
    holding_costs: number;
    closing_costs: number;
    financing_details?: {
      down_payment: number;
      interest_rate: number;
      loan_term: number;
    };
    rental_income?: number;
    property_details: {
      address: string;
      bedrooms: number;
      bathrooms: number;
      square_feet: number;
      property_type: string;
    };
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, property_id, deal_data }: DealScorerRequest = req.body;

    if (!user_id || !deal_data) {
      return res.status(400).json({ 
        error: 'User ID and deal data are required' 
      });
    }

    const creditCost = CREDIT_COSTS.DEAL_SCORER;

    // Consume credits first
    const consumeResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/credits/consume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id,
        feature_type: 'deal_scorer',
        credit_cost: creditCost,
        metadata: { property_id, deal_type: 'investment_analysis' }
      })
    });

    if (!consumeResponse.ok) {
      const error = await consumeResponse.json();
      return res.status(consumeResponse.status).json(error);
    }

    // Calculate basic metrics
    const metrics = calculateDealMetrics(deal_data);

    // Create AI prompt for deal analysis
    const prompt = createDealScorerPrompt(deal_data, metrics);

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an expert real estate investment analyst specializing in deal evaluation, BRRRR strategy, fix-and-flip analysis, and rental property investments. Provide detailed scoring and recommendations."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.5,
      max_tokens: 1500,
    });

    const scoringResult = completion.choices[0]?.message?.content;

    if (!scoringResult) {
      return res.status(500).json({ error: 'Failed to generate deal score' });
    }

    // Parse the AI response into structured data
    const structuredScore = parseScoringResult(scoringResult, metrics);

    // Save analysis to database
    const { data: savedAnalysis, error: saveError } = await supabase
      .from('ai_analyses')
      .insert({
        user_id,
        property_id,
        analysis_type: 'deal_scorer',
        input_data: deal_data,
        result_data: structuredScore,
        credits_used: creditCost,
        status: 'completed'
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving deal score:', saveError);
      return res.status(500).json({ error: 'Failed to save deal score' });
    }

    return res.status(200).json({
      success: true,
      analysis_id: savedAnalysis.id,
      deal_score: structuredScore,
      credits_used: creditCost,
      calculated_metrics: metrics
    });

  } catch (error) {
    console.error('Deal scorer API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function calculateDealMetrics(dealData: any) {
  const {
    purchase_price,
    estimated_arv,
    repair_costs,
    holding_costs,
    closing_costs,
    financing_details,
    rental_income
  } = dealData;

  // Basic calculations
  const total_investment = purchase_price + repair_costs + holding_costs + closing_costs;
  const potential_profit = estimated_arv - total_investment;
  const profit_margin = (potential_profit / total_investment) * 100;
  
  // 70% rule check
  const max_offer_70_rule = (estimated_arv * 0.7) - repair_costs;
  const meets_70_rule = purchase_price <= max_offer_70_rule;
  
  // ROI calculations
  const roi = (potential_profit / total_investment) * 100;
  
  // Cash flow analysis (if rental income provided)
  let monthly_cash_flow = 0;
  let cash_on_cash_return = 0;
  let cap_rate = 0;
  
  if (rental_income && financing_details) {
    const loan_amount = purchase_price - financing_details.down_payment;
    const monthly_payment = calculateMonthlyPayment(
      loan_amount,
      financing_details.interest_rate / 100,
      financing_details.loan_term
    );
    
    // Estimate monthly expenses (taxes, insurance, maintenance, vacancy)
    const estimated_monthly_expenses = purchase_price * 0.01 / 12; // 1% of purchase price annually
    
    monthly_cash_flow = rental_income - monthly_payment - estimated_monthly_expenses;
    cash_on_cash_return = (monthly_cash_flow * 12 / financing_details.down_payment) * 100;
    cap_rate = ((rental_income * 12) / purchase_price) * 100;
  }

  return {
    total_investment,
    potential_profit,
    profit_margin,
    roi,
    max_offer_70_rule,
    meets_70_rule,
    monthly_cash_flow,
    cash_on_cash_return,
    cap_rate,
    arv_to_purchase_ratio: estimated_arv / purchase_price
  };
}

function calculateMonthlyPayment(principal: number, monthlyRate: number, termInYears: number): number {
  const monthlyRateDecimal = monthlyRate / 12;
  const numberOfPayments = termInYears * 12;
  
  if (monthlyRateDecimal === 0) return principal / numberOfPayments;
  
  return principal * (monthlyRateDecimal * Math.pow(1 + monthlyRateDecimal, numberOfPayments)) /
    (Math.pow(1 + monthlyRateDecimal, numberOfPayments) - 1);
}

function createDealScorerPrompt(dealData: any, metrics: any): string {
  return `Analyze this real estate investment deal and provide a comprehensive score and recommendation:

DEAL DETAILS:
- Purchase Price: $${dealData.purchase_price.toLocaleString()}
- Estimated ARV: $${dealData.estimated_arv.toLocaleString()}
- Repair Costs: $${dealData.repair_costs.toLocaleString()}
- Holding Costs: $${dealData.holding_costs.toLocaleString()}
- Closing Costs: $${dealData.closing_costs.toLocaleString()}
- Property: ${dealData.property_details.address}
- Type: ${dealData.property_details.property_type}
- Size: ${dealData.property_details.bedrooms}BR/${dealData.property_details.bathrooms}BA, ${dealData.property_details.square_feet} sq ft

CALCULATED METRICS:
- Total Investment: $${metrics.total_investment.toLocaleString()}
- Potential Profit: $${metrics.potential_profit.toLocaleString()}
- ROI: ${metrics.roi.toFixed(2)}%
- Profit Margin: ${metrics.profit_margin.toFixed(2)}%
- 70% Rule: ${metrics.meets_70_rule ? 'PASS' : 'FAIL'} (Max offer: $${metrics.max_offer_70_rule.toLocaleString()})
- ARV to Purchase Ratio: ${metrics.arv_to_purchase_ratio.toFixed(2)}x

${dealData.rental_income ? `
RENTAL ANALYSIS:
- Monthly Rental Income: $${dealData.rental_income.toLocaleString()}
- Monthly Cash Flow: $${metrics.monthly_cash_flow.toLocaleString()}
- Cash-on-Cash Return: ${metrics.cash_on_cash_return.toFixed(2)}%
- Cap Rate: ${metrics.cap_rate.toFixed(2)}%
` : ''}

Please provide a JSON response with the following structure:
{
  "overall_score": number (1-100),
  "grade": "A+" | "A" | "A-" | "B+" | "B" | "B-" | "C+" | "C" | "C-" | "D" | "F",
  "recommendation": "strong_buy" | "buy" | "consider" | "pass" | "avoid",
  "score_breakdown": {
    "profitability": number (1-100),
    "risk_assessment": number (1-100),
    "market_conditions": number (1-100),
    "execution_difficulty": number (1-100)
  },
  "strengths": [string],
  "weaknesses": [string],
  "key_risks": [string],
  "improvement_suggestions": [string],
  "exit_strategies": [string],
  "timeline_estimate": string,
  "confidence_level": number (1-10),
  "summary": string
}`;
}

function parseScoringResult(result: string, metrics: any): any {
  try {
    // Try to extract JSON from the response
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        ...parsed,
        calculated_metrics: metrics,
        generated_at: new Date().toISOString()
      };
    }
    
    // Fallback: return raw text with basic structure
    return {
      raw_analysis: result,
      calculated_metrics: metrics,
      generated_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error parsing scoring result:', error);
    return {
      raw_analysis: result,
      calculated_metrics: metrics,
      generated_at: new Date().toISOString(),
      parse_error: true
    };
  }
}