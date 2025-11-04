import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, credit_amount, transaction_type = 'purchase', metadata = {} } = req.body;

    if (!user_id || !credit_amount) {
      return res.status(400).json({ 
        error: 'User ID and credit amount are required' 
      });
    }

    if (typeof credit_amount !== 'number' || credit_amount <= 0) {
      return res.status(400).json({ error: 'Credit amount must be a positive number' });
    }

    // Verify user exists
    const { data: user, error: userError } = await supabase
      .from('User')
      .select('id, credit_balance')
      .eq('id', user_id)
      .single();

    if (userError) {
      console.error('Error fetching user:', userError);
      return res.status(500).json({ error: 'Failed to fetch user data' });
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Use the add_credits function
    const { data: result, error: addError } = await supabase
      .rpc('add_credits', {
        user_uuid: user_id,
        credit_amount: credit_amount,
        transaction_type_param: transaction_type,
        transaction_metadata: {
          ...metadata,
          timestamp: new Date().toISOString()
        }
      });

    if (addError) {
      console.error('Error adding credits:', addError);
      return res.status(500).json({ error: 'Failed to add credits' });
    }

    // Get updated balance
    const { data: updatedUser, error: balanceError } = await supabase
      .from('User')
      .select('credit_balance')
      .eq('id', user_id)
      .single();

    if (balanceError) {
      console.error('Error fetching updated balance:', balanceError);
    }

    return res.status(200).json({
      success: true,
      credits_added: credit_amount,
      new_balance: updatedUser?.credit_balance || 0,
      transaction_type,
      transaction_id: result
    });

  } catch (error) {
    console.error('Add credits API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}