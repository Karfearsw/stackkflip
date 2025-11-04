-- FlipStackk Premium AI Features & Credit System Migration
-- This migration creates all tables and policies for the premium features

-- 1. Extend existing users table with premium features
ALTER TABLE users ADD COLUMN IF NOT EXISTS credit_balance INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS monthly_allocation INTEGER DEFAULT 100;
ALTER TABLE users ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_tier VARCHAR(20) DEFAULT 'starter';

-- Create indexes for credit queries
CREATE INDEX IF NOT EXISTS idx_users_credit_balance ON users(credit_balance);
CREATE INDEX IF NOT EXISTS idx_users_subscription_tier ON users(subscription_tier);

-- 2. Properties Table
CREATE TABLE IF NOT EXISTS properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wholesaler_id UUID REFERENCES users(id) ON DELETE CASCADE,
    address TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}',
    asking_price DECIMAL(12,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'pending', 'sold', 'withdrawn')),
    documents JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for properties
CREATE INDEX IF NOT EXISTS idx_properties_wholesaler_id ON properties(wholesaler_id);
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_asking_price ON properties(asking_price);
CREATE INDEX IF NOT EXISTS idx_properties_created_at ON properties(created_at DESC);

-- Enable RLS for properties
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;

-- RLS Policies for properties
DROP POLICY IF EXISTS "Users can view active properties" ON properties;
CREATE POLICY "Users can view active properties" ON properties
    FOR SELECT USING (status = 'active');

DROP POLICY IF EXISTS "Wholesalers can manage their properties" ON properties;
CREATE POLICY "Wholesalers can manage their properties" ON properties
    FOR ALL USING (auth.uid() = wholesaler_id);

-- 3. Property Swipes Table
CREATE TABLE IF NOT EXISTS property_swipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    action VARCHAR(20) NOT NULL CHECK (action IN ('like', 'dislike', 'super_like')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, property_id)
);

-- Create indexes for property swipes
CREATE INDEX IF NOT EXISTS idx_property_swipes_user_id ON property_swipes(user_id);
CREATE INDEX IF NOT EXISTS idx_property_swipes_property_id ON property_swipes(property_id);
CREATE INDEX IF NOT EXISTS idx_property_swipes_action ON property_swipes(action);

-- Enable RLS for property swipes
ALTER TABLE property_swipes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for property swipes
DROP POLICY IF EXISTS "Users can manage their own swipes" ON property_swipes;
CREATE POLICY "Users can manage their own swipes" ON property_swipes
    FOR ALL USING (auth.uid() = user_id);

-- 4. AI Analyses Table
CREATE TABLE IF NOT EXISTS ai_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
    analysis_type VARCHAR(50) NOT NULL,
    results JSONB NOT NULL DEFAULT '{}',
    credit_cost INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for AI analyses
CREATE INDEX IF NOT EXISTS idx_ai_analyses_user_id ON ai_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_analyses_property_id ON ai_analyses(property_id);
CREATE INDEX IF NOT EXISTS idx_ai_analyses_type ON ai_analyses(analysis_type);
CREATE INDEX IF NOT EXISTS idx_ai_analyses_created_at ON ai_analyses(created_at DESC);

-- Enable RLS for AI analyses
ALTER TABLE ai_analyses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for AI analyses
DROP POLICY IF EXISTS "Users can view their own analyses" ON ai_analyses;
CREATE POLICY "Users can view their own analyses" ON ai_analyses
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create analyses" ON ai_analyses;
CREATE POLICY "Users can create analyses" ON ai_analyses
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 5. Credit Transactions Table
CREATE TABLE IF NOT EXISTS credit_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    transaction_type VARCHAR(20) NOT NULL CHECK (transaction_type IN ('purchase', 'usage', 'refund', 'allocation')),
    amount INTEGER NOT NULL,
    feature_used VARCHAR(50),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for credit transactions
CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_id ON credit_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_type ON credit_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_created_at ON credit_transactions(created_at DESC);

-- Enable RLS for credit transactions
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for credit transactions
DROP POLICY IF EXISTS "Users can view their own transactions" ON credit_transactions;
CREATE POLICY "Users can view their own transactions" ON credit_transactions
    FOR SELECT USING (auth.uid() = user_id);

-- 6. Credit Packages Table
CREATE TABLE IF NOT EXISTS credit_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    credit_amount INTEGER NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    billing_cycle VARCHAR(20) DEFAULT 'one_time' CHECK (billing_cycle IN ('one_time', 'monthly', 'yearly')),
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for credit packages
ALTER TABLE credit_packages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for credit packages
DROP POLICY IF EXISTS "Anyone can view active packages" ON credit_packages;
CREATE POLICY "Anyone can view active packages" ON credit_packages
    FOR SELECT USING (active = true);

-- Insert initial credit packages
INSERT INTO credit_packages (name, credit_amount, price, billing_cycle) VALUES
('Starter Pack', 100, 19.99, 'one_time'),
('Power Pack', 500, 79.99, 'one_time'),
('Enterprise Pack', 2000, 299.99, 'one_time'),
('Monthly Starter', 200, 29.99, 'monthly'),
('Monthly Pro', 1000, 99.99, 'monthly'),
('Monthly Enterprise', 5000, 399.99, 'monthly')
ON CONFLICT DO NOTHING;

-- 7. Property Matches Table
CREATE TABLE IF NOT EXISTS property_matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    investor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    match_score DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'negotiating', 'closed', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for property matches
CREATE INDEX IF NOT EXISTS idx_property_matches_property_id ON property_matches(property_id);
CREATE INDEX IF NOT EXISTS idx_property_matches_investor_id ON property_matches(investor_id);
CREATE INDEX IF NOT EXISTS idx_property_matches_score ON property_matches(match_score DESC);
CREATE INDEX IF NOT EXISTS idx_property_matches_status ON property_matches(status);

-- Enable RLS for property matches
ALTER TABLE property_matches ENABLE ROW LEVEL SECURITY;

-- RLS Policies for property matches
DROP POLICY IF EXISTS "Investors can view their matches" ON property_matches;
CREATE POLICY "Investors can view their matches" ON property_matches
    FOR SELECT USING (auth.uid() = investor_id);

DROP POLICY IF EXISTS "Wholesalers can view matches for their properties" ON property_matches;
CREATE POLICY "Wholesalers can view matches for their properties" ON property_matches
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM properties 
            WHERE properties.id = property_matches.property_id 
            AND properties.wholesaler_id = auth.uid()
        )
    );

-- 8. Create functions for credit management
CREATE OR REPLACE FUNCTION consume_credits(
    user_uuid UUID,
    credit_amount INTEGER,
    feature_name VARCHAR(50),
    transaction_metadata JSONB DEFAULT '{}'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_balance INTEGER;
BEGIN
    -- Get current credit balance
    SELECT credit_balance INTO current_balance
    FROM users
    WHERE id = user_uuid;
    
    -- Check if user has enough credits
    IF current_balance < credit_amount THEN
        RETURN FALSE;
    END IF;
    
    -- Deduct credits from user balance
    UPDATE users
    SET credit_balance = credit_balance - credit_amount
    WHERE id = user_uuid;
    
    -- Record the transaction
    INSERT INTO credit_transactions (user_id, transaction_type, amount, feature_used, metadata)
    VALUES (user_uuid, 'usage', -credit_amount, feature_name, transaction_metadata);
    
    RETURN TRUE;
END;
$$;

-- 9. Create function to add credits
CREATE OR REPLACE FUNCTION add_credits(
    user_uuid UUID,
    credit_amount INTEGER,
    transaction_type VARCHAR(20) DEFAULT 'purchase',
    transaction_metadata JSONB DEFAULT '{}'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Add credits to user balance
    UPDATE users
    SET credit_balance = credit_balance + credit_amount
    WHERE id = user_uuid;
    
    -- Record the transaction
    INSERT INTO credit_transactions (user_id, transaction_type, amount, metadata)
    VALUES (user_uuid, transaction_type, credit_amount, transaction_metadata);
    
    RETURN TRUE;
END;
$$;

-- 10. Create function to reset monthly allocations
CREATE OR REPLACE FUNCTION reset_monthly_allocations()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Reset credit balance to monthly allocation for all users
    UPDATE users
    SET credit_balance = monthly_allocation
    WHERE subscription_tier IN ('starter', 'pro');
    
    -- Record allocation transactions
    INSERT INTO credit_transactions (user_id, transaction_type, amount, feature_used, metadata)
    SELECT 
        id,
        'allocation',
        monthly_allocation,
        'monthly_reset',
        jsonb_build_object('reset_date', NOW())
    FROM users
    WHERE subscription_tier IN ('starter', 'pro');
END;
$$;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;