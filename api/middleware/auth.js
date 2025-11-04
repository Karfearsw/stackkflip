import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabase.js';

/**
 * Middleware to authenticate users using JWT tokens
 * Expects Authorization header with Bearer token
 */
export const authenticateUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'Access token required',
        code: 'MISSING_TOKEN'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify the JWT token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ 
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }

    // Get additional user data from the User table
    const { data: userData, error: userError } = await supabase
      .from('User')
      .select('*')
      .eq('id', user.id)
      .single();

    if (userError) {
      console.error('Error fetching user data:', userError);
      return res.status(500).json({ 
        error: 'Failed to fetch user data',
        code: 'USER_FETCH_ERROR'
      });
    }

    // Attach user data to request object
    req.user = {
      id: user.id,
      email: user.email,
      role: userData?.role || 'user',
      creditBalance: userData?.credit_balance || 0,
      subscriptionTier: userData?.subscription_tier || 'starter',
      ...userData
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({ 
      error: 'Authentication failed',
      code: 'AUTH_ERROR'
    });
  }
};

/**
 * Middleware to check if user has sufficient credits for an operation
 */
export const checkCredits = (requiredCredits) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'User not authenticated',
        code: 'NOT_AUTHENTICATED'
      });
    }

    if (req.user.creditBalance < requiredCredits) {
      return res.status(402).json({ 
        error: 'Insufficient credits',
        code: 'INSUFFICIENT_CREDITS',
        required: requiredCredits,
        available: req.user.creditBalance
      });
    }

    next();
  };
};

/**
 * Middleware to check user role permissions
 */
export const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'User not authenticated',
        code: 'NOT_AUTHENTICATED'
      });
    }

    const userRole = req.user.role;
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

    if (!roles.includes(userRole)) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        code: 'INSUFFICIENT_PERMISSIONS',
        required: roles,
        current: userRole
      });
    }

    next();
  };
};

/**
 * Middleware to check subscription tier access
 */
export const requireSubscription = (allowedTiers) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'User not authenticated',
        code: 'NOT_AUTHENTICATED'
      });
    }

    const userTier = req.user.subscriptionTier;
    const tiers = Array.isArray(allowedTiers) ? allowedTiers : [allowedTiers];

    if (!tiers.includes(userTier)) {
      return res.status(403).json({ 
        error: 'Subscription upgrade required',
        code: 'SUBSCRIPTION_REQUIRED',
        required: tiers,
        current: userTier
      });
    }

    next();
  };
};