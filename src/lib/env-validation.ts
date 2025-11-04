/**
 * Environment Variable Validation Utility
 * Validates required environment variables and provides clear error messages
 */

interface EnvConfig {
  // Database
  DATABASE_URL: string;
  
  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  
  // NextAuth
  NEXTAUTH_SECRET: string;
  NEXTAUTH_URL: string;
  
  // Optional
  NEXTAUTH_URL_INTERNAL?: string;
  NEXTAUTH_TRUST_HOST?: string;
  NODE_ENV?: string;
}

export function validateEnvironmentVariables(): EnvConfig {
  const requiredVars = [
    'DATABASE_URL',
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'NEXTAUTH_SECRET',
    'NEXTAUTH_URL'
  ];

  const missingVars: string[] = [];
  const config: Partial<EnvConfig> = {};

  // Check required variables
  for (const varName of requiredVars) {
    const value = process.env[varName];
    if (!value || value.trim() === '') {
      missingVars.push(varName);
    } else {
      (config as any)[varName] = value;
    }
  }

  // Check optional variables
  config.NEXTAUTH_URL_INTERNAL = process.env.NEXTAUTH_URL_INTERNAL;
  config.NEXTAUTH_TRUST_HOST = process.env.NEXTAUTH_TRUST_HOST;
  config.NODE_ENV = process.env.NODE_ENV || 'development';

  if (missingVars.length > 0) {
    const errorMessage = `Missing required environment variables: ${missingVars.join(', ')}`;
    console.error('❌ Environment Validation Failed:', errorMessage);
    throw new Error(errorMessage);
  }

  // Validate Supabase URL format
  if (config.NEXT_PUBLIC_SUPABASE_URL && !config.NEXT_PUBLIC_SUPABASE_URL.startsWith('https://')) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL must start with https://');
  }

  // Validate NextAuth URL format
  if (config.NEXTAUTH_URL && !config.NEXTAUTH_URL.startsWith('http')) {
    throw new Error('NEXTAUTH_URL must be a valid URL starting with http:// or https://');
  }

  console.log('✅ Environment variables validated successfully');
  return config as EnvConfig;
}

export function getSupabaseConfig() {
  const env = validateEnvironmentVariables();
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

export function getNextAuthConfig() {
  const env = validateEnvironmentVariables();
  return {
    secret: env.NEXTAUTH_SECRET,
    url: env.NEXTAUTH_URL,
    urlInternal: env.NEXTAUTH_URL_INTERNAL,
    trustHost: env.NEXTAUTH_TRUST_HOST === 'true',
  };
}