import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from './env-validation';

// Get validated Supabase configuration
const { url: supabaseUrl, anonKey: supabaseAnonKey, serviceRoleKey: supabaseServiceKey } = getSupabaseConfig();

// Client-side Supabase client (for frontend)
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Server-side Supabase client (for API routes)
export const supabaseAdmin = supabaseServiceKey 
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null;

// Database types
export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'AGENT' | 'ACQUISITIONS';
  createdAt: string;
  updatedAt: string;
}

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  propertyType?: string;
  estimatedValue?: number;
  motivation?: string;
  timeline?: string;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'PROPOSAL_SENT' | 'NEGOTIATING' | 'CLOSED_WON' | 'CLOSED_LOST';
  source?: string;
  notes?: string;
  assignedToId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Buyer {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  maxBudget?: number;
  preferredAreas?: string;
  propertyTypes?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'QUALIFIED' | 'UNQUALIFIED';
  notes?: string;
  assignedToId?: string;
  createdAt: string;
  updatedAt: string;
}