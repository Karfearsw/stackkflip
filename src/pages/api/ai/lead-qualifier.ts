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

interface LeadQualifierRequest {
  user_id: string;
  lead_id?: string;
  lead_data: {
    contact_info: {
      name: string;
      phone?: string;
      email?: string;
    };
    property_info: {
      address: string;
      property_type: string;
      condition?: string;
      motivation?: string;
      timeline?: string;
      asking_price?: number;
    };
    seller_situation: {
      reason_for_selling: string;
      urgency_level: 'low' | 'medium' | 'high';
      financial_situation?: string;
      previous_attempts?: string;
      flexibility?: string;
    };
    additional_notes?: string;
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, lead_id, lead_data }: LeadQualifierRequest = req.body;

    if (!user_id || !lead_data) {
      return res.status(400).json({ 
        error: 'User ID and lead data are required' 
      });
    }

    const creditCost = CREDIT_COSTS.LEAD_QUALIFICATION;

    // Consume credits first
    const consumeResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/credits/consume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id,
        feature_type: 'lead_qualification',
        credit_cost: creditCost,
        metadata: { lead_id, property_address: lead_data.property_info.address }
      })
    });

    if (!consumeResponse.ok) {
      const error = await consumeResponse.json();
      return res.status(consumeResponse.status).json(error);
    }

    // Create AI prompt for lead qualification
    const prompt = createLeadQualificationPrompt(lead_data);

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an expert real estate lead qualification specialist with extensive experience in wholesale and investment deals. Analyze leads for motivation, urgency, and deal potential. Provide actionable insights for follow-up strategies."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.4,
      max_tokens: 1200,
    });

    const qualificationResult = completion.choices[0]?.message?.content;

    if (!qualificationResult) {
      return res.status(500).json({ error: 'Failed to qualify lead' });
    }

    // Parse the AI response into structured data
    const structuredQualification = parseQualificationResult(qualificationResult, lead_data);

    // Save qualification to database
    const { data: savedQualification, error: saveError } = await supabase
      .from('ai_analyses')
      .insert({
        user_id,
        analysis_type: 'lead_qualification',
        input_data: lead_data,
        result_data: structuredQualification,
        credits_used: creditCost,
        status: 'completed'
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving lead qualification:', saveError);
      return res.status(500).json({ error: 'Failed to save lead qualification' });
    }

    // Update lead record if lead_id provided
    if (lead_id) {
      await supabase
        .from('Lead')
        .update({
          qualification_score: structuredQualification.overall_score,
          qualification_notes: structuredQualification.summary,
          priority_level: structuredQualification.priority_level,
          updated_at: new Date().toISOString()
        })
        .eq('id', lead_id);
    }

    return res.status(200).json({
      success: true,
      qualification_id: savedQualification.id,
      qualification: structuredQualification,
      credits_used: creditCost
    });

  } catch (error) {
    console.error('Lead qualifier API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function createLeadQualificationPrompt(leadData: any): string {
  const { contact_info, property_info, seller_situation, additional_notes } = leadData;

  return `Analyze this real estate lead and provide a comprehensive qualification assessment:

CONTACT INFORMATION:
- Name: ${contact_info.name}
- Phone: ${contact_info.phone || 'Not provided'}
- Email: ${contact_info.email || 'Not provided'}

PROPERTY INFORMATION:
- Address: ${property_info.address}
- Property Type: ${property_info.property_type}
- Condition: ${property_info.condition || 'Not specified'}
- Motivation: ${property_info.motivation || 'Not specified'}
- Timeline: ${property_info.timeline || 'Not specified'}
- Asking Price: ${property_info.asking_price ? `$${property_info.asking_price.toLocaleString()}` : 'Not provided'}

SELLER SITUATION:
- Reason for Selling: ${seller_situation.reason_for_selling}
- Urgency Level: ${seller_situation.urgency_level}
- Financial Situation: ${seller_situation.financial_situation || 'Not specified'}
- Previous Attempts: ${seller_situation.previous_attempts || 'Not specified'}
- Flexibility: ${seller_situation.flexibility || 'Not specified'}

ADDITIONAL NOTES:
${additional_notes || 'None provided'}

Please provide a JSON response with the following structure:
{
  "overall_score": number (1-100),
  "priority_level": "hot" | "warm" | "cold",
  "qualification_grade": "A" | "B" | "C" | "D" | "F",
  "motivation_analysis": {
    "motivation_score": number (1-10),
    "urgency_score": number (1-10),
    "financial_pressure": "high" | "medium" | "low",
    "timeline_realistic": boolean
  },
  "deal_potential": {
    "likelihood_to_close": number (1-100),
    "estimated_discount_potential": number,
    "property_condition_concerns": [string],
    "market_factors": [string]
  },
  "red_flags": [string],
  "positive_indicators": [string],
  "recommended_actions": [string],
  "follow_up_strategy": {
    "next_contact_timeframe": string,
    "preferred_communication": "phone" | "email" | "text" | "in_person",
    "key_questions_to_ask": [string],
    "documents_to_request": [string]
  },
  "negotiation_insights": {
    "seller_flexibility": "high" | "medium" | "low",
    "price_sensitivity": "high" | "medium" | "low",
    "key_pain_points": [string],
    "value_propositions": [string]
  },
  "estimated_timeline": string,
  "confidence_level": number (1-10),
  "summary": string,
  "next_steps": [string]
}`;
}

function parseQualificationResult(result: string, leadData: any): any {
  try {
    // Try to extract JSON from the response
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        ...parsed,
        lead_data: leadData,
        generated_at: new Date().toISOString()
      };
    }
    
    // Fallback: return raw text with basic structure
    return {
      raw_qualification: result,
      lead_data: leadData,
      generated_at: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error parsing qualification result:', error);
    return {
      raw_qualification: result,
      lead_data: leadData,
      generated_at: new Date().toISOString(),
      parse_error: true
    };
  }
}