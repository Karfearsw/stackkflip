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

interface ContractGeneratorRequest {
  user_id: string;
  contract_type: 'purchase_agreement' | 'wholesale_contract' | 'lease_agreement' | 'assignment_contract';
  contract_data: {
    buyer_info: {
      name: string;
      address: string;
      phone?: string;
      email?: string;
    };
    seller_info: {
      name: string;
      address: string;
      phone?: string;
      email?: string;
    };
    property_info: {
      address: string;
      legal_description?: string;
      purchase_price: number;
      earnest_money?: number;
      closing_date?: string;
    };
    terms: {
      financing_contingency?: boolean;
      inspection_period?: number;
      closing_costs_responsibility?: 'buyer' | 'seller' | 'split';
      special_conditions?: string[];
    };
    state: string;
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, contract_type, contract_data }: ContractGeneratorRequest = req.body;

    if (!user_id || !contract_type || !contract_data) {
      return res.status(400).json({ 
        error: 'User ID, contract type, and contract data are required' 
      });
    }

    const creditCost = CREDIT_COSTS.CONTRACT_GENERATION;

    // Consume credits first
    const consumeResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/credits/consume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id,
        feature_type: 'contract_generation',
        credit_cost: creditCost,
        metadata: { contract_type, state: contract_data.state }
      })
    });

    if (!consumeResponse.ok) {
      const error = await consumeResponse.json();
      return res.status(consumeResponse.status).json(error);
    }

    // Create AI prompt for contract generation
    const prompt = createContractPrompt(contract_type, contract_data);

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an experienced real estate attorney specializing in investment contracts. Generate legally sound contract templates while emphasizing that all contracts should be reviewed by a qualified attorney before use. Include appropriate disclaimers."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 3000,
    });

    const contractResult = completion.choices[0]?.message?.content;

    if (!contractResult) {
      return res.status(500).json({ error: 'Failed to generate contract' });
    }

    // Parse and structure the contract
    const structuredContract = parseContractResult(contractResult, contract_type, contract_data);

    // Save contract to database
    const { data: savedContract, error: saveError } = await supabase
      .from('ai_analyses')
      .insert({
        user_id,
        analysis_type: 'contract_generation',
        input_data: { contract_type, ...contract_data },
        result_data: structuredContract,
        credits_used: creditCost,
        status: 'completed'
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving contract:', saveError);
      return res.status(500).json({ error: 'Failed to save contract' });
    }

    return res.status(200).json({
      success: true,
      contract_id: savedContract.id,
      contract: structuredContract,
      credits_used: creditCost,
      contract_type
    });

  } catch (error) {
    console.error('Contract generator API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function createContractPrompt(contractType: string, contractData: any): string {
  const { buyer_info, seller_info, property_info, terms, state } = contractData;

  return `Generate a ${contractType.replace('_', ' ')} contract template for ${state} with the following details:

BUYER INFORMATION:
- Name: ${buyer_info.name}
- Address: ${buyer_info.address}
- Phone: ${buyer_info.phone || 'Not provided'}
- Email: ${buyer_info.email || 'Not provided'}

SELLER INFORMATION:
- Name: ${seller_info.name}
- Address: ${seller_info.address}
- Phone: ${seller_info.phone || 'Not provided'}
- Email: ${seller_info.email || 'Not provided'}

PROPERTY INFORMATION:
- Address: ${property_info.address}
- Legal Description: ${property_info.legal_description || 'To be inserted'}
- Purchase Price: $${property_info.purchase_price.toLocaleString()}
- Earnest Money: $${property_info.earnest_money?.toLocaleString() || 'To be determined'}
- Closing Date: ${property_info.closing_date || 'To be determined'}

CONTRACT TERMS:
- Financing Contingency: ${terms.financing_contingency ? 'Yes' : 'No'}
- Inspection Period: ${terms.inspection_period || 'Standard'} days
- Closing Costs: ${terms.closing_costs_responsibility || 'To be negotiated'}
- Special Conditions: ${terms.special_conditions?.join(', ') || 'None specified'}

Please generate a comprehensive contract that includes:
1. Complete legal language appropriate for ${state}
2. All standard clauses and contingencies
3. Proper formatting with sections and subsections
4. Signature blocks and date fields
5. Important legal disclaimers
6. State-specific requirements where applicable

IMPORTANT: Include a prominent disclaimer that this contract template should be reviewed by a qualified attorney before use and that it's for informational purposes only.

Format the response as a structured document with clear sections and professional formatting.`;
}

function parseContractResult(result: string, contractType: string, contractData: any): any {
  try {
    // Structure the contract result
    const sections = result.split('\n\n').filter(section => section.trim());
    
    return {
      contract_type: contractType,
      generated_at: new Date().toISOString(),
      state: contractData.state,
      parties: {
        buyer: contractData.buyer_info,
        seller: contractData.seller_info
      },
      property: contractData.property_info,
      terms: contractData.terms,
      contract_content: result,
      sections: sections,
      disclaimer: "This contract template is for informational purposes only and should be reviewed by a qualified attorney before use. Laws vary by state and jurisdiction.",
      word_count: result.split(' ').length,
      estimated_pages: Math.ceil(result.split(' ').length / 250)
    };
  } catch (error) {
    console.error('Error parsing contract result:', error);
    return {
      contract_type: contractType,
      generated_at: new Date().toISOString(),
      raw_contract: result,
      parse_error: true,
      disclaimer: "This contract template is for informational purposes only and should be reviewed by a qualified attorney before use."
    };
  }
}