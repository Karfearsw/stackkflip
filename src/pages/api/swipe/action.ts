import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface SwipeActionRequest {
  user_id: string;
  property_id: string;
  action: 'like' | 'dislike' | 'super_like' | 'pass';
  metadata?: {
    swipe_duration?: number;
    viewed_images?: number;
    notes?: string;
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { user_id, property_id, action, metadata = {} }: SwipeActionRequest = req.body;

    if (!user_id || !property_id || !action) {
      return res.status(400).json({ 
        error: 'User ID, property ID, and action are required' 
      });
    }

    if (!['like', 'dislike', 'super_like', 'pass'].includes(action)) {
      return res.status(400).json({ error: 'Invalid action type' });
    }

    // Check if user already swiped on this property
    const { data: existingSwipe, error: checkError } = await supabase
      .from('property_swipes')
      .select('id, action')
      .eq('user_id', user_id)
      .eq('property_id', property_id)
      .single();

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('Error checking existing swipe:', checkError);
      return res.status(500).json({ error: 'Failed to check existing swipe' });
    }

    if (existingSwipe) {
      return res.status(409).json({ 
        error: 'Property already swiped',
        existing_action: existingSwipe.action
      });
    }

    // Get property details for matching logic
    const { data: property, error: propertyError } = await supabase
      .from('premium_properties')
      .select('id, wholesaler_id, price, address, city, state')
      .eq('id', property_id)
      .single();

    if (propertyError) {
      console.error('Error fetching property:', propertyError);
      return res.status(500).json({ error: 'Failed to fetch property details' });
    }

    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    // Record the swipe action
    const { data: swipeRecord, error: swipeError } = await supabase
      .from('property_swipes')
      .insert({
        user_id,
        property_id,
        action,
        metadata: {
          ...metadata,
          property_price: property.price,
          property_address: property.address,
          timestamp: new Date().toISOString()
        }
      })
      .select()
      .single();

    if (swipeError) {
      console.error('Error recording swipe:', swipeError);
      return res.status(500).json({ error: 'Failed to record swipe action' });
    }

    let matchResult = null;

    // Handle like and super_like actions - check for potential matches
    if (action === 'like' || action === 'super_like') {
      // Check if this creates a match (mutual interest)
      const matchData = await handlePotentialMatch(user_id, property_id, property.wholesaler_id, action);
      if (matchData) {
        matchResult = matchData;
      }

      // Update user preferences based on liked properties
      await updateUserPreferences(user_id, property, action);
    }

    // Get updated swipe statistics
    const stats = await getSwipeStatistics(user_id);

    const response: any = {
      success: true,
      swipe_id: swipeRecord.id,
      action,
      property_id,
      statistics: stats
    };

    if (matchResult) {
      response.match = matchResult;
      response.is_match = true;
    }

    return res.status(200).json(response);

  } catch (error) {
    console.error('Swipe action API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function handlePotentialMatch(userId: string, propertyId: string, wholesalerId: string, action: string) {
  try {
    // For now, we'll create a match record when someone likes/super_likes a property
    // In a more complex system, this could involve wholesaler approval or mutual matching
    
    const { data: match, error: matchError } = await supabase
      .from('property_matches')
      .insert({
        investor_id: userId,
        wholesaler_id: wholesalerId,
        property_id: propertyId,
        match_type: action === 'super_like' ? 'super_match' : 'standard_match',
        status: 'pending',
        investor_action: action,
        metadata: {
          created_via: 'property_swipe',
          timestamp: new Date().toISOString()
        }
      })
      .select(`
        id,
        match_type,
        status,
        created_at,
        premium_properties!inner(address, price, bedrooms, bathrooms, images)
      `)
      .single();

    if (matchError) {
      console.error('Error creating match:', matchError);
      return null;
    }

    // Send notification to wholesaler (could be implemented later)
    // await sendMatchNotification(wholesalerId, userId, propertyId, action);

    return {
      match_id: match.id,
      match_type: match.match_type,
      status: match.status,
      property: match.premium_properties,
      created_at: match.created_at
    };

  } catch (error) {
    console.error('Error handling potential match:', error);
    return null;
  }
}

async function updateUserPreferences(userId: string, property: any, action: string) {
  try {
    // Get current user preferences
    const { data: user, error: userError } = await supabase
      .from('User')
      .select('preferences')
      .eq('id', userId)
      .single();

    if (userError) {
      console.error('Error fetching user preferences:', userError);
      return;
    }

    const currentPrefs = user?.preferences || {};
    
    // Update preferences based on liked properties
    if (action === 'like' || action === 'super_like') {
      // Track liked property types
      if (!currentPrefs.liked_property_types) {
        currentPrefs.liked_property_types = {};
      }
      const propType = property.property_type || 'unknown';
      currentPrefs.liked_property_types[propType] = (currentPrefs.liked_property_types[propType] || 0) + 1;

      // Track liked locations
      if (!currentPrefs.liked_locations) {
        currentPrefs.liked_locations = {};
      }
      const location = `${property.city}, ${property.state}`;
      currentPrefs.liked_locations[location] = (currentPrefs.liked_locations[location] || 0) + 1;

      // Track price ranges
      if (!currentPrefs.price_preferences) {
        currentPrefs.price_preferences = { ranges: {} };
      }
      const priceRange = getPriceRange(property.price);
      currentPrefs.price_preferences.ranges[priceRange] = (currentPrefs.price_preferences.ranges[priceRange] || 0) + 1;
    }

    // Update user preferences
    await supabase
      .from('User')
      .update({ preferences: currentPrefs })
      .eq('id', userId);

  } catch (error) {
    console.error('Error updating user preferences:', error);
  }
}

function getPriceRange(price: number): string {
  if (price < 50000) return '0-50k';
  if (price < 100000) return '50k-100k';
  if (price < 200000) return '100k-200k';
  if (price < 300000) return '200k-300k';
  if (price < 500000) return '300k-500k';
  return '500k+';
}

async function getSwipeStatistics(userId: string) {
  try {
    const { data: swipes, error } = await supabase
      .from('property_swipes')
      .select('action')
      .eq('user_id', userId);

    if (error) {
      console.error('Error fetching swipe statistics:', error);
      return null;
    }

    const stats = {
      total_swipes: swipes?.length || 0,
      likes: swipes?.filter(s => s.action === 'like').length || 0,
      dislikes: swipes?.filter(s => s.action === 'dislike').length || 0,
      super_likes: swipes?.filter(s => s.action === 'super_like').length || 0,
      passes: swipes?.filter(s => s.action === 'pass').length || 0,
    };

    stats.like_rate = stats.total_swipes > 0 ? 
      Math.round(((stats.likes + stats.super_likes) / stats.total_swipes) * 100) : 0;

    return stats;

  } catch (error) {
    console.error('Error calculating swipe statistics:', error);
    return null;
  }
}