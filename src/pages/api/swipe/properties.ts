import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface SwipePropertiesRequest {
  user_id: string;
  filters?: {
    min_price?: number;
    max_price?: number;
    property_type?: string;
    bedrooms?: number;
    bathrooms?: number;
    location?: string;
    max_distance?: number;
  };
  limit?: number;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, filters = {}, limit = 10 } = req.query as any;

    if (!user_id) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    // Get user preferences to enhance filtering
    const { data: userPrefs, error: prefsError } = await supabase
      .from('User')
      .select('preferences')
      .eq('id', user_id)
      .single();

    if (prefsError) {
      console.error('Error fetching user preferences:', prefsError);
    }

    const userPreferences = userPrefs?.preferences || {};

    // Get properties that user hasn't swiped on yet
    const { data: swipedProperties, error: swipedError } = await supabase
      .from('property_swipes')
      .select('property_id')
      .eq('user_id', user_id);

    if (swipedError) {
      console.error('Error fetching swiped properties:', swipedError);
      return res.status(500).json({ error: 'Failed to fetch swiped properties' });
    }

    const swipedPropertyIds = swipedProperties?.map(s => s.property_id) || [];

    // Build query for available properties
    let query = supabase
      .from('premium_properties')
      .select(`
        id,
        address,
        city,
        state,
        zip_code,
        price,
        bedrooms,
        bathrooms,
        square_feet,
        lot_size,
        year_built,
        property_type,
        description,
        images,
        features,
        neighborhood_info,
        investment_metrics,
        wholesaler_id,
        created_at
      `)
      .eq('status', 'active')
      .not('id', 'in', `(${swipedPropertyIds.join(',') || 'null'})`)
      .order('created_at', { ascending: false })
      .limit(parseInt(limit.toString()));

    // Apply filters
    if (filters.min_price) {
      query = query.gte('price', filters.min_price);
    }
    if (filters.max_price) {
      query = query.lte('price', filters.max_price);
    }
    if (filters.property_type) {
      query = query.eq('property_type', filters.property_type);
    }
    if (filters.bedrooms) {
      query = query.gte('bedrooms', filters.bedrooms);
    }
    if (filters.bathrooms) {
      query = query.gte('bathrooms', filters.bathrooms);
    }
    if (filters.location) {
      query = query.or(`city.ilike.%${filters.location}%,state.ilike.%${filters.location}%`);
    }

    const { data: properties, error: propertiesError } = await query;

    if (propertiesError) {
      console.error('Error fetching properties:', propertiesError);
      return res.status(500).json({ error: 'Failed to fetch properties' });
    }

    // Enhance properties with calculated metrics and match scores
    const enhancedProperties = properties?.map(property => {
      const matchScore = calculateMatchScore(property, userPreferences, filters);
      
      return {
        ...property,
        match_score: matchScore,
        price_per_sqft: property.square_feet ? Math.round(property.price / property.square_feet) : null,
        estimated_monthly_payment: calculateEstimatedPayment(property.price),
        investment_highlights: generateInvestmentHighlights(property),
        swipe_metadata: {
          total_swipes_on_property: 0, // Could be calculated from property_swipes table
          like_percentage: 0, // Could be calculated from property_swipes table
        }
      };
    }) || [];

    // Sort by match score (highest first)
    enhancedProperties.sort((a, b) => b.match_score - a.match_score);

    return res.status(200).json({
      success: true,
      properties: enhancedProperties,
      total_available: enhancedProperties.length,
      filters_applied: filters,
      user_preferences: userPreferences
    });

  } catch (error) {
    console.error('Swipe properties API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

function calculateMatchScore(property: any, userPreferences: any, filters: any): number {
  let score = 50; // Base score

  // Price preference matching
  if (userPreferences.preferred_price_range) {
    const { min, max } = userPreferences.preferred_price_range;
    if (property.price >= min && property.price <= max) {
      score += 20;
    } else if (property.price < min) {
      score -= Math.min(20, ((min - property.price) / min) * 20);
    } else {
      score -= Math.min(20, ((property.price - max) / max) * 20);
    }
  }

  // Property type preference
  if (userPreferences.preferred_property_types?.includes(property.property_type)) {
    score += 15;
  }

  // Location preference
  if (userPreferences.preferred_locations?.some((loc: string) => 
    property.city.toLowerCase().includes(loc.toLowerCase()) ||
    property.state.toLowerCase().includes(loc.toLowerCase())
  )) {
    score += 15;
  }

  // Investment metrics bonus
  if (property.investment_metrics) {
    const metrics = property.investment_metrics;
    if (metrics.cap_rate && metrics.cap_rate > 8) score += 10;
    if (metrics.cash_flow && metrics.cash_flow > 200) score += 10;
    if (metrics.roi && metrics.roi > 15) score += 10;
  }

  // Property condition and features
  if (property.features?.includes('recently_renovated')) score += 5;
  if (property.features?.includes('tenant_occupied')) score += 5;
  if (property.features?.includes('below_market_rent')) score += 10;

  // Ensure score is between 0 and 100
  return Math.max(0, Math.min(100, Math.round(score)));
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
  
  if (property.price_per_sqft && property.price_per_sqft < 100) {
    highlights.push(`Low price per sq ft: $${property.price_per_sqft}`);
  }
  
  if (property.investment_metrics?.cap_rate > 8) {
    highlights.push(`High cap rate: ${property.investment_metrics.cap_rate}%`);
  }
  
  if (property.investment_metrics?.cash_flow > 200) {
    highlights.push(`Positive cash flow: $${property.investment_metrics.cash_flow}/month`);
  }
  
  if (property.year_built && property.year_built > 2000) {
    highlights.push('Newer construction');
  }
  
  if (property.features?.includes('recently_renovated')) {
    highlights.push('Recently renovated');
  }
  
  if (property.lot_size && property.lot_size > 0.25) {
    highlights.push(`Large lot: ${property.lot_size} acres`);
  }
  
  return highlights.slice(0, 3); // Return top 3 highlights
}