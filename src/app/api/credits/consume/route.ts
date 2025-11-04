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
 * POST /api/credits/consume
 * Consume credits for a specific feature
 */
export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { amount, featureUsed, referenceId, metadata = {} } = body;

    // Validate input
    if (!amount || amount <= 0) {
      return NextResponse.json(
        { error: 'Invalid credit amount' },
        { status: 400 }
      );
    }

    if (!featureUsed) {
      return NextResponse.json(
        { error: 'Feature used is required' },
        { status: 400 }
      );
    }

    // Call the consume_credits function
    const { data, error } = await supabase.rpc('consume_credits', {
      p_user_id: user.id,
      p_amount: amount,
      p_feature_used: featureUsed,
      p_reference_id: referenceId || null,
      p_metadata: metadata
    });

    if (error) {
      console.error('Error consuming credits:', error);
      return NextResponse.json(
        { error: 'Failed to consume credits' },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { 
          error: 'Insufficient credits',
          code: 'INSUFFICIENT_CREDITS'
        },
        { status: 400 }
      );
    }

    // Get updated balance
    const { data: userData, error: balanceError } = await supabase
      .from('User')
      .select('credit_balance')
      .eq('id', user.id)
      .single();

    if (balanceError) {
      console.error('Error fetching updated balance:', balanceError);
    }

    return NextResponse.json({
      success: true,
      data: {
        consumed: amount,
        remainingBalance: userData?.credit_balance || 0,
        featureUsed,
        referenceId
      }
    });
  } catch (error) {
    console.error('Credit consumption error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}