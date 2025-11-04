import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

/**
 * GET /api/credits/balance
 * Get current user's credit balance and subscription info
 */
export async function GET(request: NextRequest) {
  try {
    // Get user from authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Access token required', code: 'MISSING_TOKEN' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Verify the JWT token with Supabase
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Invalid or expired token', code: 'INVALID_TOKEN' },
        { status: 401 }
      );
    }

    const { data: userData, error } = await supabase
      .from('User')
      .select('credit_balance, monthly_allocation, subscription_tier, last_credit_renewal')
      .eq('id', user.id)
      .single();

    if (error) {
      console.error('Error fetching credit balance:', error);
      return NextResponse.json(
        { error: 'Failed to fetch credit balance' },
        { status: 500 }
      );
    }

    const usagePercentage = userData.monthly_allocation > 0 
      ? Math.round(((userData.monthly_allocation - userData.credit_balance) / userData.monthly_allocation) * 100)
      : 0;

    return NextResponse.json({
      success: true,
      data: {
        creditBalance: userData.credit_balance || 0,
        monthlyAllocation: userData.monthly_allocation || 100,
        subscriptionTier: userData.subscription_tier || 'starter',
        lastRenewal: userData.last_credit_renewal,
        usagePercentage
      }
    });
  } catch (error) {
    console.error('Credit balance error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}