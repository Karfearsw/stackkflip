import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = 'https://octipyiqduroxelobtli.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9jdGlweWlxZHVyb3hlbG9idGxpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDg2OTQ0OCwiZXhwIjoyMDc2NDQ1NDQ4fQ.zGF86oZVqFuJLWSRWKbhCjogqFODBAzOU0Lajt5iIuU';

// Create Supabase client with service role key for backend operations
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Export configuration for use in other parts of the application
export const supabaseConfig = {
  url: supabaseUrl,
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9jdGlweWlxZHVyb3hlbG9idGxpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA4Njk0NDgsImV4cCI6MjA3NjQ0NTQ0OH0.6zLDVWD7sXFT0FPGLW7rzIVYyRSSg71zTTBV08_Fn3s',
  serviceRoleKey: supabaseServiceKey
};