import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, status = 'all', limit = 20 } = req.query;

    if (!user_id || typeof user_id !== 'string') {
      return res.status(400).json({ error: 'User ID is required' });
    }

    // Build query for matches
    let query = supabase
      .from('property_matches')
      .select(`
        id,
        match_type,
        status,
        investor_action,
        wholesaler_action,
        created_at,
        updated_at,
        metadata,
        premium_properties!inner(
          id,
          address,
          city,
          state,
          price,
          bedrooms,
          bathrooms,
          square_feet,
          property_type,
          images,
          investment_metrics
        ),
        wholesaler:User!property_matches_wholesaler_id_fkey(
          id,
          name,
          email,
          company_name
        )
      `)
      .eq('investor_id', user_id)
      .order('created_at', { ascending: false })
      .limit(parseInt(limit.toString()));

    // Apply status filter
    if (status !== 'all') {
      query = query.eq('status', status);
    }

    const { data: matches, error: matchesError } = await query;

    if (matchesError) {
      console.error('Error fetching matches:', matchesError);
      return res.status(500).json({ error: 'Failed to fetch matches' });
    }

    // Enhance matches with additional data
    const enhancedMatches = matches?.map(match => ({
      id: match.id,
      match_type: match.match_type,
      status: match.status,
      created_at: match.created_at,
      updated_at: match.updated_at,
      property: {
        ...match.premium_properties,
        price_per_sqft: match.premium_properties.square_feet ? 
          Math.round(match.premium_properties.price / match.premium_properties.square_feet) : null,
        estimated_monthly_payment: calculateEstimatedPayment(match.premium_properties.price),
        investment_highlights: generateInvestmentHighlights(match.premium_properties)
      },
      wholesaler: {
        id: match.wholesaler.id,
        name: match.wholesaler.name,
        email: match.wholesaler.email,
        company_name: match.wholesaler.company_name
      },
      actions: {
        investor: match.investor_action,
        wholesaler: match.wholesaler_action
      },
      metadata: match.metadata,
      match_score: calculateMatchScore(match),
      days_since_match: Math.floor((new Date().getTime() - new Date(match.created_at).getTime()) / (1000 * 60 * 60 * 24))
    })) || [];

    // Get match statistics
    const stats = await getMatchStatistics(user_id);

    return res.status(200).json({
      success: true,
      matches: enhancedMatches,
      total_matches: enhancedMatches.length,
      statistics: stats,
      filters: { status, limit }
    });

  } catch (error) {
    console.error('Matches API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function calculateEstimatedPayment(price: number): number {
  // Rough estimate: 20% down, 7% interest, 30-year loan
  const loanAmount = price * 0.8;
  const monthlyRate = 0.07 / 12;
  const numPayments = 30 * 12;
  
  const monthlyPayment = loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
    (Math.pow(1 + monthlyRate, numPayments) - 1);
  
  return Math.round(monthlyPayment);
}

function generateInvestmentHighlights(property: any): string[] {
  const highlights = [];
  
  const pricePerSqft = property.square_feet ? Math.round(property.price / property.square_feet) : null;
  if (pricePerSqft && pricePerSqft < 100) {
    highlights.push(`Low price per sq ft: $${pricePerSqft}`);
  }
  
  if (property.investment_metrics?.cap_rate > 8) {
    highlights.push(`High cap rate: ${property.investment_metrics.cap_rate}%`);
  }
  
  if (property.investment_metrics?.cash_flow > 200) {
    highlights.push(`Positive cash flow: $${property.investment_metrics.cash_flow}/month`);
  }
  
  if (property.investment_metrics?.roi > 15) {
    highlights.push(`High ROI: ${property.investment_metrics.roi}%`);
  }
  
  return highlights.slice(0, 3); // Return top 3 highlights
}

function calculateMatchScore(match: any): number {
  let score = 50; // Base score

  // Match type bonus
  if (match.match_type === 'super_match') score += 20;
  else if (match.match_type === 'standard_match') score += 10;

  // Status bonus/penalty
  if (match.status === 'active') score += 15;
  else if (match.status === 'pending') score += 5;
  else if (match.status === 'declined') score -= 20;

  // Property investment metrics
  if (match.premium_properties.investment_metrics) {
    const metrics = match.premium_properties.investment_metrics;
    if (metrics.cap_rate && metrics.cap_rate > 8) score += 10;
    if (metrics.cash_flow && metrics.cash_flow > 200) score += 10;
    if (metrics.roi && metrics.roi > 15) score += 10;
  }

  // Recency bonus (newer matches score higher)
  const daysSinceMatch = Math.floor((new Date().getTime() - new Date(match.created_at).getTime()) / (1000 * 60 * 60 * 24));
  if (daysSinceMatch < 7) score += 10;
  else if (daysSinceMatch < 30) score += 5;
  else if (daysSinceMatch > 90) score -= 10;

  return Math.max(0, Math.min(100, Math.round(score)));
}

async function getMatchStatistics(userId: string) {
  try {
    const { data: matches, error } = await supabase
      .from('property_matches')
      .select('status, match_type, created_at')
      .eq('investor_id', userId);

    if (error) {
      console.error('Error fetching match statistics:', error);
      return null;
    }

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const stats = {
      total_matches: matches?.length || 0,
      active_matches: matches?.filter(m => m.status === 'active').length || 0,
      pending_matches: matches?.filter(m => m.status === 'pending').length || 0,
      declined_matches: matches?.filter(m => m.status === 'declined').length || 0,
      super_matches: matches?.filter(m => m.match_type === 'super_match').length || 0,
      matches_this_month: matches?.filter(m => new Date(m.created_at) >= thirtyDaysAgo).length || 0,
    };

    stats.match_rate = stats.total_matches > 0 ? 
      Math.round((stats.active_matches / stats.total_matches) * 100) : 0;

    return stats;

  } catch (error) {
    console.error('Error calculating match statistics:', error);
    return null;
  }
}