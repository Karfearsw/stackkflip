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
 * GET /api/credits/packages
 * Get available credit packages for purchase
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const billingCycle = searchParams.get('billingCycle');

    let query = supabase
      .from('credit_packages')
      .select('*')
      .eq('active', true)
      .order('sort_order');

    if (billingCycle) {
      query = query.eq('billing_cycle', billingCycle);
    }

    const { data: packages, error } = await query;

    if (error) {
      console.error('Error fetching credit packages:', error);
      return NextResponse.json(
        { error: 'Failed to fetch credit packages' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: packages || []
    });
  } catch (error) {
    console.error('Credit packages error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}