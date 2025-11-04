import express from 'express';
import { supabase } from '../config/supabase.js';
import { authenticateUser } from '../middleware/auth.js';

const router = express.Router();

// =============================================
// CREDIT BALANCE AND MANAGEMENT ENDPOINTS
// =============================================

/**
 * GET /api/credits/balance
 * Get current user's credit balance and subscription info
 */
router.get('/balance', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;

    const { data: user, error } = await supabase
      .from('User')
      .select('credit_balance, monthly_allocation, subscription_tier, last_credit_renewal')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching credit balance:', error);
      return res.status(500).json({ error: 'Failed to fetch credit balance' });
    }

    res.json({
      success: true,
      data: {
        creditBalance: user.credit_balance || 0,
        monthlyAllocation: user.monthly_allocation || 100,
        subscriptionTier: user.subscription_tier || 'starter',
        lastRenewal: user.last_credit_renewal,
        usagePercentage: Math.round(((user.monthly_allocation - user.credit_balance) / user.monthly_allocation) * 100)
      }
    });
  } catch (error) {
    console.error('Credit balance error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/credits/transactions
 * Get user's credit transaction history with pagination
 */
router.get('/transactions', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, type } = req.query;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('credit_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (type) {
      query = query.eq('transaction_type', type);
    }

    const { data: transactions, error, count } = await query;

    if (error) {
      console.error('Error fetching transactions:', error);
      return res.status(500).json({ error: 'Failed to fetch transactions' });
    }

    res.json({
      success: true,
      data: {
        transactions: transactions || [],
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit)
        }
      }
    });
  } catch (error) {
    console.error('Transactions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/credits/consume
 * Consume credits for a specific feature
 */
router.post('/consume', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { amount, featureUsed, referenceId, metadata = {} } = req.body;

    // Validate input
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid credit amount' });
    }

    if (!featureUsed) {
      return res.status(400).json({ error: 'Feature used is required' });
    }

    // Call the consume_credits function
    const { data, error } = await supabase.rpc('consume_credits', {
      p_user_id: userId,
      p_amount: amount,
      p_feature_used: featureUsed,
      p_reference_id: referenceId || null,
      p_metadata: metadata
    });

    if (error) {
      console.error('Error consuming credits:', error);
      return res.status(500).json({ error: 'Failed to consume credits' });
    }

    if (!data) {
      return res.status(400).json({ 
        error: 'Insufficient credits',
        code: 'INSUFFICIENT_CREDITS'
      });
    }

    // Get updated balance
    const { data: user, error: balanceError } = await supabase
      .from('User')
      .select('credit_balance')
      .eq('id', userId)
      .single();

    if (balanceError) {
      console.error('Error fetching updated balance:', balanceError);
    }

    res.json({
      success: true,
      data: {
        consumed: amount,
        remainingBalance: user?.credit_balance || 0,
        featureUsed,
        referenceId
      }
    });
  } catch (error) {
    console.error('Credit consumption error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/credits/add
 * Add credits to user account (for purchases, bonuses, etc.)
 */
router.post('/add', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { amount, transactionType = 'purchase', metadata = {} } = req.body;

    // Validate input
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid credit amount' });
    }

    // Call the add_credits function
    const { data, error } = await supabase.rpc('add_credits', {
      p_user_id: userId,
      p_amount: amount,
      p_transaction_type: transactionType,
      p_metadata: metadata
    });

    if (error) {
      console.error('Error adding credits:', error);
      return res.status(500).json({ error: 'Failed to add credits' });
    }

    // Get updated balance
    const { data: user, error: balanceError } = await supabase
      .from('User')
      .select('credit_balance')
      .eq('id', userId)
      .single();

    if (balanceError) {
      console.error('Error fetching updated balance:', balanceError);
    }

    res.json({
      success: true,
      data: {
        added: amount,
        newBalance: user?.credit_balance || 0,
        transactionType
      }
    });
  } catch (error) {
    console.error('Credit addition error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/credits/packages
 * Get available credit packages for purchase
 */
router.get('/packages', async (req, res) => {
  try {
    const { billingCycle } = req.query;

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
      return res.status(500).json({ error: 'Failed to fetch credit packages' });
    }

    res.json({
      success: true,
      data: packages || []
    });
  } catch (error) {
    console.error('Credit packages error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/credits/subscription/update
 * Update user's subscription tier and monthly allocation
 */
router.post('/subscription/update', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { subscriptionTier, monthlyAllocation } = req.body;

    // Validate subscription tier
    const validTiers = ['starter', 'pro', 'enterprise'];
    if (!validTiers.includes(subscriptionTier)) {
      return res.status(400).json({ error: 'Invalid subscription tier' });
    }

    const { data, error } = await supabase
      .from('User')
      .update({
        subscription_tier: subscriptionTier,
        monthly_allocation: monthlyAllocation,
        last_credit_renewal: new Date().toISOString()
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      console.error('Error updating subscription:', error);
      return res.status(500).json({ error: 'Failed to update subscription' });
    }

    res.json({
      success: true,
      data: {
        subscriptionTier: data.subscription_tier,
        monthlyAllocation: data.monthly_allocation,
        lastRenewal: data.last_credit_renewal
      }
    });
  } catch (error) {
    console.error('Subscription update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/credits/analytics
 * Get credit usage analytics for the user
 */
router.get('/analytics', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;
    const { period = '30d' } = req.query;

    // Calculate date range based on period
    const endDate = new Date();
    const startDate = new Date();
    
    switch (period) {
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
      default:
        startDate.setDate(endDate.getDate() - 30);
    }

    // Get usage analytics from the view
    const { data: analytics, error: analyticsError } = await supabase
      .from('user_credit_analytics')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (analyticsError) {
      console.error('Error fetching analytics:', analyticsError);
    }

    // Get feature usage breakdown
    const { data: featureUsage, error: featureError } = await supabase
      .from('credit_transactions')
      .select('feature_used, amount')
      .eq('user_id', userId)
      .eq('transaction_type', 'usage')
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString());

    if (featureError) {
      console.error('Error fetching feature usage:', featureError);
    }

    // Process feature usage data
    const featureBreakdown = {};
    if (featureUsage) {
      featureUsage.forEach(transaction => {
        const feature = transaction.feature_used || 'unknown';
        featureBreakdown[feature] = (featureBreakdown[feature] || 0) + Math.abs(transaction.amount);
      });
    }

    res.json({
      success: true,
      data: {
        period,
        overview: analytics || {
          total_transactions: 0,
          total_credits_used: 0,
          total_credits_purchased: 0,
          total_ai_analyses: 0
        },
        featureBreakdown,
        dateRange: {
          start: startDate.toISOString(),
          end: endDate.toISOString()
        }
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/credits/renew-monthly
 * Manually trigger monthly credit renewal (for testing or admin purposes)
 */
router.post('/renew-monthly', authenticateUser, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user's current subscription info
    const { data: user, error: userError } = await supabase
      .from('User')
      .select('monthly_allocation, subscription_tier, last_credit_renewal')
      .eq('id', userId)
      .single();

    if (userError) {
      console.error('Error fetching user:', userError);
      return res.status(500).json({ error: 'Failed to fetch user data' });
    }

    // Check if renewal is due (for testing, allow manual renewal)
    const lastRenewal = new Date(user.last_credit_renewal);
    const now = new Date();
    const daysSinceRenewal = Math.floor((now - lastRenewal) / (1000 * 60 * 60 * 24));

    // Add monthly allocation as credits
    const { data: addResult, error: addError } = await supabase.rpc('add_credits', {
      p_user_id: userId,
      p_amount: user.monthly_allocation,
      p_transaction_type: 'allocation',
      p_metadata: {
        renewal_type: 'monthly',
        subscription_tier: user.subscription_tier,
        days_since_last_renewal: daysSinceRenewal
      }
    });

    if (addError) {
      console.error('Error adding renewal credits:', addError);
      return res.status(500).json({ error: 'Failed to renew credits' });
    }

    // Update last renewal date
    const { error: updateError } = await supabase
      .from('User')
      .update({ last_credit_renewal: now.toISOString() })
      .eq('id', userId);

    if (updateError) {
      console.error('Error updating renewal date:', updateError);
    }

    res.json({
      success: true,
      data: {
        creditsAdded: user.monthly_allocation,
        subscriptionTier: user.subscription_tier,
        renewalDate: now.toISOString(),
        daysSinceLastRenewal: daysSinceRenewal
      }
    });
  } catch (error) {
    console.error('Monthly renewal error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;