import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method === 'GET') {
      return await handleGetProperties(req, res);
    } else if (req.method === 'POST') {
      return await handleCreateProperty(req, res);
    } else if (req.method === 'PUT') {
      return await handleUpdateProperty(req, res);
    } else if (req.method === 'DELETE') {
      return await handleDeleteProperty(req, res);
    } else {
      return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Wholesaler properties API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function handleGetProperties(req: NextApiRequest, res: NextApiResponse) {
  const { wholesaler_id, status = 'all', limit = 20, offset = 0 } = req.query;

  if (!wholesaler_id || typeof wholesaler_id !== 'string') {
    return res.status(400).json({ error: 'Wholesaler ID is required' });
  }

  // Build query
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
      status,
      created_at,
      updated_at
    `)
    .eq('wholesaler_id', wholesaler_id)
    .order('created_at', { ascending: false })
    .range(parseInt(offset.toString()), parseInt(offset.toString()) + parseInt(limit.toString()) - 1);

  if (status !== 'all') {
    query = query.eq('status', status);
  }

  const { data: properties, error: propertiesError } = await query;

  if (propertiesError) {
    console.error('Error fetching properties:', propertiesError);
    return res.status(500).json({ error: 'Failed to fetch properties' });
  }

  // Get property statistics
  const stats = await getPropertyStatistics(wholesaler_id.toString());

  // Enhance properties with engagement data
  const enhancedProperties = await Promise.all(
    properties?.map(async (property) => {
      const engagement = await getPropertyEngagement(property.id);
      return {
        ...property,
        engagement,
        price_per_sqft: property.square_feet ? Math.round(property.price / property.square_feet) : null,
        days_on_market: Math.floor((new Date().getTime() - new Date(property.created_at).getTime()) / (1000 * 60 * 60 * 24))
      };
    }) || []
  );

  return res.status(200).json({
    success: true,
    properties: enhancedProperties,
    total_properties: enhancedProperties.length,
    statistics: stats,
    filters: { status, limit, offset }
  });
}

async function handleCreateProperty(req: NextApiRequest, res: NextApiResponse) {
  const {
    wholesaler_id,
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
    images = [],
    features = [],
    neighborhood_info = {},
    investment_metrics = {}
  } = req.body;

  // Validate required fields
  if (!wholesaler_id || !address || !city || !state || !price || !property_type) {
    return res.status(400).json({ 
      error: 'Wholesaler ID, address, city, state, price, and property type are required' 
    });
  }

  // Verify wholesaler exists and has permission
  const { data: wholesaler, error: wholesalerError } = await supabase
    .from('User')
    .select('id, role')
    .eq('id', wholesaler_id)
    .single();

  if (wholesalerError || !wholesaler) {
    return res.status(404).json({ error: 'Wholesaler not found' });
  }

  if (wholesaler.role !== 'wholesaler') {
    return res.status(403).json({ error: 'User is not authorized as a wholesaler' });
  }

  // Create property
  const { data: property, error: createError } = await supabase
    .from('premium_properties')
    .insert({
      wholesaler_id,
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
      status: 'active'
    })
    .select()
    .single();

  if (createError) {
    console.error('Error creating property:', createError);
    return res.status(500).json({ error: 'Failed to create property' });
  }

  return res.status(201).json({
    success: true,
    property: {
      ...property,
      price_per_sqft: property.square_feet ? Math.round(property.price / property.square_feet) : null
    }
  });
}

async function handleUpdateProperty(req: NextApiRequest, res: NextApiResponse) {
  const { property_id, wholesaler_id, ...updateData } = req.body;

  if (!property_id || !wholesaler_id) {
    return res.status(400).json({ error: 'Property ID and wholesaler ID are required' });
  }

  // Verify ownership
  const { data: property, error: propertyError } = await supabase
    .from('premium_properties')
    .select('id, wholesaler_id')
    .eq('id', property_id)
    .eq('wholesaler_id', wholesaler_id)
    .single();

  if (propertyError || !property) {
    return res.status(404).json({ error: 'Property not found or access denied' });
  }

  // Update property
  const { data: updatedProperty, error: updateError } = await supabase
    .from('premium_properties')
    .update({
      ...updateData,
      updated_at: new Date().toISOString()
    })
    .eq('id', property_id)
    .select()
    .single();

  if (updateError) {
    console.error('Error updating property:', updateError);
    return res.status(500).json({ error: 'Failed to update property' });
  }

  return res.status(200).json({
    success: true,
    property: {
      ...updatedProperty,
      price_per_sqft: updatedProperty.square_feet ? Math.round(updatedProperty.price / updatedProperty.square_feet) : null
    }
  });
}

async function handleDeleteProperty(req: NextApiRequest, res: NextApiResponse) {
  const { property_id, wholesaler_id } = req.query;

  if (!property_id || !wholesaler_id) {
    return res.status(400).json({ error: 'Property ID and wholesaler ID are required' });
  }

  // Verify ownership
  const { data: property, error: propertyError } = await supabase
    .from('premium_properties')
    .select('id, wholesaler_id')
    .eq('id', property_id)
    .eq('wholesaler_id', wholesaler_id)
    .single();

  if (propertyError || !property) {
    return res.status(404).json({ error: 'Property not found or access denied' });
  }

  // Soft delete by updating status
  const { error: deleteError } = await supabase
    .from('premium_properties')
    .update({ 
      status: 'deleted',
      updated_at: new Date().toISOString()
    })
    .eq('id', property_id);

  if (deleteError) {
    console.error('Error deleting property:', deleteError);
    return res.status(500).json({ error: 'Failed to delete property' });
  }

  return res.status(200).json({
    success: true,
    message: 'Property deleted successfully'
  });
}

async function getPropertyStatistics(wholesalerId: string) {
  try {
    const { data: properties, error } = await supabase
      .from('premium_properties')
      .select('status, created_at, price')
      .eq('wholesaler_id', wholesalerId);

    if (error) {
      console.error('Error fetching property statistics:', error);
      return null;
    }

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const stats = {
      total_properties: properties?.length || 0,
      active_properties: properties?.filter(p => p.status === 'active').length || 0,
      sold_properties: properties?.filter(p => p.status === 'sold').length || 0,
      pending_properties: properties?.filter(p => p.status === 'pending').length || 0,
      properties_this_month: properties?.filter(p => new Date(p.created_at) >= thirtyDaysAgo).length || 0,
      average_price: properties?.length ? 
        Math.round(properties.reduce((sum, p) => sum + p.price, 0) / properties.length) : 0
    };

    return stats;

  } catch (error) {
    console.error('Error calculating property statistics:', error);
    return null;
  }
}

async function getPropertyEngagement(propertyId: string) {
  try {
    // Get swipe data
    const { data: swipes, error: swipeError } = await supabase
      .from('property_swipes')
      .select('action')
      .eq('property_id', propertyId);

    if (swipeError) {
      console.error('Error fetching swipe data:', swipeError);
      return null;
    }

    // Get match data
    const { data: matches, error: matchError } = await supabase
      .from('property_matches')
      .select('status')
      .eq('property_id', propertyId);

    if (matchError) {
      console.error('Error fetching match data:', matchError);
      return null;
    }

    const engagement = {
      total_views: swipes?.length || 0,
      likes: swipes?.filter(s => s.action === 'like').length || 0,
      super_likes: swipes?.filter(s => s.action === 'super_like').length || 0,
      dislikes: swipes?.filter(s => s.action === 'dislike').length || 0,
      total_matches: matches?.length || 0,
      active_matches: matches?.filter(m => m.status === 'active').length || 0,
    };

    engagement.like_rate = engagement.total_views > 0 ? 
      Math.round(((engagement.likes + engagement.super_likes) / engagement.total_views) * 100) : 0;

    return engagement;

  } catch (error) {
    console.error('Error calculating property engagement:', error);
    return null;
  }
}